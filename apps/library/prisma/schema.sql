CREATE SCHEMA IF NOT EXISTS library;
DO $$ BEGIN
  IF to_regtype('library."BookCopyStatus"') IS NULL THEN
    CREATE TYPE library."BookCopyStatus" AS ENUM ('AVAILABLE', 'BORROWED', 'LOST', 'DAMAGED', 'REFERENCE', 'WITHDRAWN');
  END IF;
  IF to_regtype('library."LoanStatus"') IS NULL THEN
    CREATE TYPE library."LoanStatus" AS ENUM ('BORROWED', 'RETURNED', 'PARTIALLY_RETURNED', 'OVERDUE', 'LOST');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS library."LibraryBookTitle" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, code text UNIQUE, title text NOT NULL,
  author text, publisher text, "publishYear" integer, category text, "shelfLocation" text,
  description text, isbn text UNIQUE, "totalCopies" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now()
);
ALTER TABLE library."LibraryBookTitle" ADD COLUMN IF NOT EXISTS classification text;
ALTER TABLE library."LibraryBookTitle" ADD COLUMN IF NOT EXISTS language text;
CREATE TABLE IF NOT EXISTS library."LibraryBookCopy" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "bookTitleId" text NOT NULL REFERENCES library."LibraryBookTitle"(id) ON DELETE CASCADE,
  "copyCode" text NOT NULL UNIQUE, status library."BookCopyStatus" NOT NULL DEFAULT 'AVAILABLE',
  condition text, "createdAt" timestamp(3) NOT NULL DEFAULT now()
);
ALTER TABLE library."LibraryBookCopy" ADD COLUMN IF NOT EXISTS "acquiredOn" date;
ALTER TABLE library."LibraryBookCopy" ADD COLUMN IF NOT EXISTS "acquisitionSource" text;
ALTER TABLE library."LibraryBookCopy" ADD COLUMN IF NOT EXISTS "acquisitionCost" numeric(12,0) CHECK ("acquisitionCost" >= 0);
CREATE INDEX IF NOT EXISTS library_copy_title_idx ON library."LibraryBookCopy"("bookTitleId");

CREATE TABLE IF NOT EXISTS library."Borrower" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "studentId" text UNIQUE, "fullName" text, "cardCode" text UNIQUE, "classLabel" text,
  kind text NOT NULL DEFAULT 'STUDENT' CHECK (kind IN ('STUDENT','STAFF','GUEST')),
  active boolean NOT NULL DEFAULT true, "expiresOn" date, "createdAt" timestamptz NOT NULL DEFAULT now(),
  CHECK ("studentId" IS NOT NULL OR ("fullName" IS NOT NULL AND "cardCode" IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS library."LibraryLoan" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "loanCode" text UNIQUE, "bookCopyId" text REFERENCES library."LibraryBookCopy"(id),
  "borrowerId" text NOT NULL REFERENCES library."Borrower"(id),
  "borrowedDate" timestamp(3) NOT NULL DEFAULT now(), "dueDate" timestamp(3) NOT NULL,
  "returnedDate" timestamp(3), status library."LoanStatus" NOT NULL DEFAULT 'BORROWED', note text,
  "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now()
);
ALTER TABLE library."LibraryLoan" ADD COLUMN IF NOT EXISTS "renewalCount" integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS library."LibraryLoanItem" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "loanId" text NOT NULL REFERENCES library."LibraryLoan"(id) ON DELETE CASCADE,
  "bookCopyId" text NOT NULL REFERENCES library."LibraryBookCopy"(id),
  status library."LoanStatus" NOT NULL DEFAULT 'BORROWED', "returnedDate" timestamp(3),
  note text, "createdAt" timestamp(3) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS library_loan_item_loan_idx ON library."LibraryLoanItem"("loanId");
CREATE INDEX IF NOT EXISTS library_loan_due_idx ON library."LibraryLoan"("dueDate") WHERE "returnedDate" IS NULL;
CREATE SEQUENCE IF NOT EXISTS library.loan_code_seq;

CREATE TABLE IF NOT EXISTS library."Policy" (
  kind text PRIMARY KEY CHECK (kind IN ('STUDENT','STAFF','GUEST')),
  "maxBooks" integer NOT NULL CHECK ("maxBooks" BETWEEN 1 AND 100),
  "loanDays" integer NOT NULL CHECK ("loanDays" BETWEEN 1 AND 365),
  "renewalDays" integer NOT NULL CHECK ("renewalDays" BETWEEN 1 AND 365),
  "maxRenewals" integer NOT NULL CHECK ("maxRenewals" BETWEEN 0 AND 20),
  "holdDays" integer NOT NULL CHECK ("holdDays" BETWEEN 1 AND 90),
  "blockOverdue" boolean NOT NULL DEFAULT true
);
INSERT INTO library."Policy" (kind, "maxBooks", "loanDays", "renewalDays", "maxRenewals", "holdDays")
VALUES ('STUDENT',5,14,7,2,7), ('STAFF',10,30,14,2,7), ('GUEST',3,7,7,1,5) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS library."Hold" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "borrowerId" text NOT NULL REFERENCES library."Borrower"(id),
  "bookTitleId" text NOT NULL REFERENCES library."LibraryBookTitle"(id),
  status text NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING','FULFILLED','CANCELED','EXPIRED')),
  "createdAt" timestamptz NOT NULL DEFAULT now(), "expiresAt" timestamptz,
  "closedAt" timestamptz, "pickedCopyId" text REFERENCES library."LibraryBookCopy"(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS library_hold_one_waiting ON library."Hold"("borrowerId", "bookTitleId") WHERE status = 'WAITING';
CREATE INDEX IF NOT EXISTS library_hold_queue_idx ON library."Hold"("bookTitleId", "createdAt", id) WHERE status = 'WAITING';

CREATE TABLE IF NOT EXISTS library."Inventory" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, label text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "closedAt" timestamptz, "createdBy" text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS library_one_open_inventory ON library."Inventory" ((true)) WHERE "closedAt" IS NULL;
CREATE TABLE IF NOT EXISTS library."InventoryItem" (
  "inventoryId" text REFERENCES library."Inventory"(id) ON DELETE CASCADE,
  "copyId" text REFERENCES library."LibraryBookCopy"(id), "expectedStatus" library."BookCopyStatus" NOT NULL,
  "seenAt" timestamptz, "seenBy" text, PRIMARY KEY ("inventoryId", "copyId")
);
CREATE TABLE IF NOT EXISTS library."Activity" (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL, action text NOT NULL,
  "entityId" text, detail text, "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS library."LocalAccount" (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text, username text NOT NULL UNIQUE,
  "passwordHash" text NOT NULL, "fullName" text NOT NULL,
  role text NOT NULL CHECK (role IN ('ADMIN','LIBRARIAN','READER')),
  "borrowerId" text UNIQUE REFERENCES library."Borrower"(id), active boolean NOT NULL DEFAULT true,
  CHECK (role <> 'READER' OR "borrowerId" IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS library."LocalSession" (
  "tokenHash" text PRIMARY KEY, "accountId" text NOT NULL REFERENCES library."LocalAccount"(id) ON DELETE CASCADE,
  "expiresAt" timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS library_session_expiry ON library."LocalSession"("expiresAt");
CREATE TABLE IF NOT EXISTS library."AccountRole" (
  "accountId" text PRIMARY KEY, role text NOT NULL CHECK (role IN ('ADMIN','LIBRARIAN')),
  "updatedBy" text, "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS library."LoginThrottle" (
  key text PRIMARY KEY, attempts integer NOT NULL DEFAULT 0, "expiresAt" timestamptz NOT NULL
);

DO $$ BEGIN
  IF to_regclass('library."DirectoryStudent"') IS NULL THEN
    EXECUTE 'CREATE VIEW library."DirectoryStudent" AS SELECT NULL::text AS id, NULL::text AS code, NULL::text AS "fullName", NULL::text AS "className", false AS active WHERE false';
  END IF;
  IF to_regclass('library."SharedAccount"') IS NULL THEN
    EXECUTE 'CREATE VIEW library."SharedAccount" AS SELECT NULL::text AS id, NULL::text AS username, NULL::text AS "passwordHash", NULL::text AS "fullName", NULL::text AS role, false AS enabled, false AS "mustChangePassword", NULL::timestamptz AS "tokensValidAfter", NULL::text AS "studentId" WHERE false';
  END IF;
END $$;

CREATE OR REPLACE VIEW library."BorrowerView" AS
SELECT b.id, b."studentId", coalesce(d.code, b."cardCode", b.id) AS code,
  coalesce(d."fullName", b."fullName", 'Bạn đọc lưu trữ') AS name,
  coalesce(d."className", b."classLabel") AS "className", b.kind,
  b.active AND (b."studentId" IS NULL OR coalesce(d.active, false)) AS active, b.active AS "cardActive", b."expiresOn"
FROM library."Borrower" b LEFT JOIN library."DirectoryStudent" d ON d.id = b."studentId";
