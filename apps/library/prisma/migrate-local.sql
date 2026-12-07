\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() !~ '^edu_directory_local_' OR
    (inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1', '::1')) OR
    to_regclass('directory.student') IS NULL THEN
    RAISE EXCEPTION 'Chỉ chuyển thư viện trên bản sao local của hệ thống có Danh bạ';
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS library;
ALTER TABLE edu."LibraryBookTitle" SET SCHEMA library;
ALTER TABLE edu."LibraryBookCopy" SET SCHEMA library;
ALTER TABLE edu."LibraryLoan" SET SCHEMA library;
ALTER TABLE edu."LibraryLoanItem" SET SCHEMA library;
\ir schema.sql
ALTER TABLE library."LibraryBookCopy" ALTER COLUMN status DROP DEFAULT;
ALTER TABLE library."LibraryBookCopy" ALTER COLUMN status TYPE library."BookCopyStatus" USING status::text::library."BookCopyStatus";
ALTER TABLE library."LibraryBookCopy" ALTER COLUMN status SET DEFAULT 'AVAILABLE';
ALTER TABLE library."LibraryLoan" ALTER COLUMN status DROP DEFAULT;
ALTER TABLE library."LibraryLoan" ALTER COLUMN status TYPE library."LoanStatus" USING status::text::library."LoanStatus";
ALTER TABLE library."LibraryLoan" ALTER COLUMN status SET DEFAULT 'BORROWED';
ALTER TABLE library."LibraryLoanItem" ALTER COLUMN status DROP DEFAULT;
ALTER TABLE library."LibraryLoanItem" ALTER COLUMN status TYPE library."LoanStatus" USING status::text::library."LoanStatus";
ALTER TABLE library."LibraryLoanItem" ALTER COLUMN status SET DEFAULT 'BORROWED';

-- Đổi khóa người mượn trong cùng giao dịch, giữ id của mọi đầu sách, bản sao, phiếu và dòng phiếu.
ALTER TABLE library."LibraryLoan" ADD COLUMN "borrowerId" text REFERENCES library."Borrower"(id);
INSERT INTO library."Borrower" ("studentId") SELECT DISTINCT "studentId" FROM library."LibraryLoan";
UPDATE library."LibraryLoan" l SET "borrowerId" = b.id FROM library."Borrower" b WHERE b."studentId" = l."studentId";
ALTER TABLE library."LibraryLoan" ALTER COLUMN "borrowerId" SET NOT NULL, DROP COLUMN "studentId";
ALTER TABLE library."Borrower" ADD CONSTRAINT library_borrower_student_fk FOREIGN KEY ("studentId") REFERENCES directory.student(id) ON DELETE CASCADE;

ALTER TABLE library."LibraryBookTitle" ALTER COLUMN id SET DEFAULT gen_random_uuid()::text, ALTER COLUMN "updatedAt" SET DEFAULT now();
ALTER TABLE library."LibraryBookCopy" ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
ALTER TABLE library."LibraryLoan" ALTER COLUMN id SET DEFAULT gen_random_uuid()::text, ALTER COLUMN "updatedAt" SET DEFAULT now();
ALTER TABLE library."LibraryLoanItem" ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
INSERT INTO library."LibraryLoanItem" ("loanId", "bookCopyId", status, "returnedDate", "createdAt")
SELECT l.id, l."bookCopyId", CASE WHEN l.status IN ('RETURNED','LOST') THEN l.status ELSE 'BORROWED' END,
  l."returnedDate", l."createdAt"
FROM library."LibraryLoan" l WHERE l."bookCopyId" IS NOT NULL
  AND NOT EXISTS (SELECT FROM library."LibraryLoanItem" i WHERE i."loanId"=l.id AND i."bookCopyId"=l."bookCopyId");
\ir invariants.sql

CREATE OR REPLACE VIEW library."DirectoryStudent" AS
SELECT s.id, s.code, s."fullName", c."className", (u."isActive" AND a.status = 'ACTIVE') AS active
FROM directory.student s JOIN edu."User" u ON u.id = s."userId" JOIN public."User" a ON a.id = u."accountId"
LEFT JOIN directory.academic_year y ON y."schoolYear" = edu.cur_school_year()
LEFT JOIN directory.enrollment e ON e."studentId" = s.id AND e."academicYearId" = y.id
LEFT JOIN directory.school_class c ON c.id = e."schoolClassId";
CREATE TABLE IF NOT EXISTS library."AccountRole" (
  "accountId" text PRIMARY KEY, role text NOT NULL CHECK (role IN ('ADMIN','LIBRARIAN')),
  "updatedBy" text, "updatedAt" timestamptz NOT NULL DEFAULT now()
);
-- Vai trò Thư viện: quản trị tối cao luôn là ADMIN; còn lại ưu tiên vai trò gán riêng ở library."AccountRole",
-- chưa gán thì mặc định theo hồ sơ (như trước đây) để không ai mất quyền khi nâng cấp.
CREATE OR REPLACE VIEW library."SharedAccount" AS
SELECT a.id, a.username, a."passwordHash", coalesce(s."fullName", a."fullName") AS "fullName",
  CASE WHEN a.role = 'ADMIN' AND a."superAdmin" THEN 'ADMIN'
    WHEN ar.role IS NOT NULL THEN ar.role
    WHEN 'ADMIN' = ANY(u.roles) THEN 'ADMIN'
    WHEN u.roles && ARRAY['LIBRARIAN','PRINCIPAL','VICE_PRINCIPAL']::edu."Role"[] THEN 'LIBRARIAN'
    WHEN s.id IS NOT NULL THEN 'READER' END AS role,
  (a.status = 'ACTIVE' AND coalesce(u."isActive", a."superAdmin") AND (u."lockedUntil" IS NULL OR u."lockedUntil" <= now())) AS enabled,
  a."mustChangePassword", u."tokensValidAfter" AT TIME ZONE 'UTC' AS "tokensValidAfter", s.id AS "studentId"
FROM public."User" a LEFT JOIN edu."User" u ON u."accountId" = a.id LEFT JOIN directory.student s ON s."userId" = u.id
LEFT JOIN library."AccountRole" ar ON ar."accountId" = a.id
WHERE a.role NOT IN ('GUEST','DEPARTMENT_ACCOUNT');

-- Read contracts for pages and reminder jobs in EduConnect, and older dashboard clients.
CREATE VIEW edu."LibraryBookTitle" AS SELECT id, code, title, author, publisher, "publishYear", category, "shelfLocation",
  description, isbn, "totalCopies", "createdAt", "updatedAt" FROM library."LibraryBookTitle";
CREATE VIEW edu."LibraryBookCopy" AS SELECT id, "bookTitleId", "copyCode",
  CASE WHEN status::text IN ('DAMAGED','REFERENCE','WITHDRAWN') THEN 'LOST'::edu."BookCopyStatus" ELSE status::text::edu."BookCopyStatus" END AS status,
  condition, "createdAt" FROM library."LibraryBookCopy";
CREATE VIEW edu."LibraryLoan" AS SELECT l.id, l."loanCode", l."bookCopyId", b."studentId", l."borrowedDate", l."dueDate", l."returnedDate",
  l.status::text::edu."LoanStatus" AS status, l.note, l."createdAt", l."updatedAt"
FROM library."LibraryLoan" l JOIN library."Borrower" b ON b.id=l."borrowerId" WHERE b."studentId" IS NOT NULL;
CREATE VIEW edu."LibraryLoanItem" AS SELECT id, "loanId", "bookCopyId", status::text::edu."LoanStatus" AS status,
  "returnedDate", note, "createdAt" FROM library."LibraryLoanItem";

CREATE FUNCTION library.notify_borrower(p_borrower text, p_title text, p_body text) RETURNS void LANGUAGE sql AS $$
 INSERT INTO edu."Notification"(id,"userId",title,content,type,link)
 SELECT gen_random_uuid()::text,s."userId",p_title,p_body,'LIBRARY','/thu-vien?tab=my-loans'
 FROM library."Borrower" b JOIN directory.student s ON s.id=b."studentId" WHERE b.id=p_borrower
$$;
COMMIT;
