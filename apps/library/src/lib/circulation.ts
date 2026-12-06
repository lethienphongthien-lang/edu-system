import type { PoolClient } from "pg";
import { rows, transaction } from "./db";

export class LibraryError extends Error {}
export const OPEN_LOANS = "('BORROWED','PARTIALLY_RETURNED','OVERDUE')";
const OPEN_ITEMS = "('BORROWED','OVERDUE')";
export const COPY_STATES = ["AVAILABLE", "BORROWED", "LOST", "DAMAGED", "REFERENCE", "WITHDRAWN"] as const;
export const BORROWER_KINDS = ["STUDENT", "STAFF", "GUEST"] as const;
export type Kind = typeof BORROWER_KINDS[number];
export type CopyState = typeof COPY_STATES[number];
type Policy = { maxBooks: number; loanDays: number; renewalDays: number; maxRenewals: number; holdDays: number; blockOverdue: boolean };
type Borrower = { id: string; name: string; code: string; kind: Kind; active: boolean; expiresOn: Date | null };
type Copy = { id: string; copyCode: string; bookTitleId: string; title: string; status: CopyState };

export async function activity(tx: PoolClient, actor: string, action: string, entityId: string, detail?: string) {
  await tx.query('INSERT INTO library."Activity" (actor,action,"entityId",detail) VALUES ($1,$2,$3,$4)', [actor, action, entityId, detail ?? null]);
}
async function notify(tx: PoolClient, borrower: string, title: string, content: string) {
  const { rows: [available] } = await tx.query<{ ready: boolean }>(`SELECT to_regprocedure('library.notify_borrower(text,text,text)') IS NOT NULL AS ready`);
  if (available.ready) await tx.query('SELECT library.notify_borrower($1,$2,$3)', [borrower, title, content]);
}
export async function linkStudent(studentId: string, client?: PoolClient): Promise<string> {
  if (!client) return transaction((tx) => linkStudent(studentId, tx));
  const { rows: [student] } = await client.query('SELECT id FROM library."DirectoryStudent" WHERE id=$1 AND active', [studentId]);
  if (!student) throw new LibraryError("Học sinh chưa có hồ sơ đang hoạt động trong Danh bạ.");
  const { rows: [borrower] } = await client.query<{ id: string }>(`INSERT INTO library."Borrower"("studentId") VALUES($1)
    ON CONFLICT ("studentId") DO UPDATE SET "studentId"=excluded."studentId" RETURNING id`, [studentId]);
  return borrower.id;
}
async function lockReader(tx: PoolClient, borrowerId: string) {
  const { rowCount } = await tx.query('SELECT id FROM library."Borrower" WHERE id=$1 FOR UPDATE', [borrowerId]);
  if (!rowCount) throw new LibraryError("Bạn đọc không tồn tại.");
  const { rows: [borrower] } = await tx.query<Borrower & { expired: boolean }>(`SELECT *, "expiresOn" < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS expired
    FROM library."BorrowerView" WHERE id=$1`, [borrowerId]);
  if (!borrower.active || borrower.expired) throw new LibraryError("Thẻ bạn đọc đang khóa hoặc đã hết hạn.");
  const { rows: [policy] } = await tx.query<Policy>('SELECT * FROM library."Policy" WHERE kind=$1', [borrower.kind]);
  return { borrower, policy };
}
async function lockTitles(tx: PoolClient, ids: string[]) {
  await tx.query('SELECT id FROM library."LibraryBookTitle" WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE', [ids]);
}

export async function checkout(input: { borrowerId: string; barcodes: string[]; dueOn?: string; note?: string }, actor: string) {
  return transaction(async (tx) => {
    const { borrower, policy } = await lockReader(tx, input.borrowerId);
    if (!input.barcodes.length || input.barcodes.length > 100 || new Set(input.barcodes).size !== input.barcodes.length) {
      throw new LibraryError("Nhập từ 1–100 mã bản sao khác nhau.");
    }
    const { rows: [usage] } = await tx.query<{ books: number; overdue: boolean }>(`SELECT count(*)::int books,
      coalesce(bool_or(l."dueDate" < (now() AT TIME ZONE 'UTC')),false) overdue FROM library."LibraryLoan" l
      JOIN library."LibraryLoanItem" i ON i."loanId"=l.id WHERE l."borrowerId"=$1 AND i.status IN ${OPEN_ITEMS}`, [borrower.id]);
    if (policy.blockOverdue && usage.overdue) throw new LibraryError("Bạn đọc đang có sách quá hạn.");
    if (usage.books + input.barcodes.length > policy.maxBooks) throw new LibraryError(`Vượt hạn mức ${policy.maxBooks} cuốn đang mượn.`);
    const { rows: found } = await tx.query<{ bookTitleId: string }>('SELECT "bookTitleId" FROM library."LibraryBookCopy" WHERE "copyCode"=ANY($1::text[])', [input.barcodes]);
    await lockTitles(tx, found.map((copy) => copy.bookTitleId));
    const { rows: copies } = await tx.query<Copy>(`SELECT c.id,c."copyCode",c."bookTitleId",c.status,t.title FROM library."LibraryBookCopy" c
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE c."copyCode"=ANY($1::text[]) ORDER BY c.id FOR UPDATE OF c`, [input.barcodes]);
    if (copies.length !== input.barcodes.length) throw new LibraryError("Có mã vạch không tồn tại trong kho.");
    for (const copy of copies) if (copy.status !== "AVAILABLE") throw new LibraryError(`${copy.copyCode} · ${copy.title} chưa sẵn sàng cho mượn.`);

    for (const titleId of new Set(copies.map((copy) => copy.bookTitleId))) {
      const { rows: queue } = await tx.query<{ id: string; borrowerId: string }>(`SELECT id,"borrowerId" FROM library."Hold"
        WHERE "bookTitleId"=$1 AND status='WAITING' AND ("expiresAt" IS NULL OR "expiresAt">now()) ORDER BY "createdAt",id FOR UPDATE`, [titleId]);
      const selected = copies.filter((copy) => copy.bookTitleId === titleId);
      const { rows: [stock] } = await tx.query<{ count: number }>(`SELECT count(*)::int AS count FROM library."LibraryBookCopy" WHERE "bookTitleId"=$1 AND status='AVAILABLE'`, [titleId]);
      const mine = queue.findIndex((hold) => hold.borrowerId === borrower.id);
      const othersFirst = mine < 0 ? queue.length : mine;
      if (stock.count - selected.length < othersFirst || (selected.length > 1 && stock.count - selected.length < queue.length - (mine < 0 ? 0 : 1))) {
        throw new LibraryError(`${selected[0].title} có lượt đặt trước đang chờ.`);
      }
      if (mine >= 0) await tx.query(`UPDATE library."Hold" SET status='FULFILLED',"pickedCopyId"=$2,"closedAt"=now() WHERE id=$1`, [queue[mine].id, selected[0].id]);
    }

    const { rows: [due] } = await tx.query<{ valid: boolean; at: Date }>(`SELECT ($1::date IS NULL OR $1::date BETWEEN
        (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date+$2::int) AS valid,
      (((coalesce($1::date,(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date+$2::int)+1)::timestamp
        - interval '1 millisecond') AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'UTC' AS at`, [input.dueOn || null, policy.loanDays]);
    if (!due.valid) throw new LibraryError(`Hạn trả tối đa ${policy.loanDays} ngày theo nhóm bạn đọc.`);
    const { rows: [loan] } = await tx.query<{ id: string; loanCode: string }>(`INSERT INTO library."LibraryLoan" ("loanCode","borrowerId","dueDate",note)
      VALUES ('PM-'||to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYYMMDD')||'-L'||nextval('library.loan_code_seq'),$1,$2,$3)
      RETURNING id,"loanCode"`, [borrower.id, due.at, input.note ?? null]);
    const ids = copies.map((copy) => copy.id);
    await tx.query(`INSERT INTO library."LibraryLoanItem" ("loanId","bookCopyId") SELECT $1,unnest($2::text[])`, [loan.id, ids]);
    await tx.query(`UPDATE library."LibraryBookCopy" SET status='BORROWED' WHERE id=ANY($1::text[])`, [ids]);
    await activity(tx, actor, "CHECKOUT", loan.id, `${loan.loanCode} · ${copies.length} cuốn`);
    await notify(tx, borrower.id, "Phiếu mượn sách thư viện", `${loan.loanCode} · ${copies.length} cuốn · Hạn ${new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(due.at)}`);
    return loan;
  });
}

export async function checkin(input: { loanId?: string; barcode?: string; disposition: "AVAILABLE" | "DAMAGED" | "LOST"; note?: string }, actor: string) {
  return transaction(async (tx) => {
    let loanId = input.loanId;
    if (input.barcode) {
      const { rows: [match] } = await tx.query<{ loanId: string }>(`SELECT i."loanId" FROM library."LibraryLoanItem" i
        JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId" WHERE c."copyCode"=$1 AND i.status IN ${OPEN_ITEMS}`, [input.barcode]);
      loanId = match?.loanId;
    }
    if (!loanId) throw new LibraryError("Bản sao này không nằm trong phiếu mượn đang mở.");
    await tx.query('SELECT id FROM library."LibraryLoan" WHERE id=$1 FOR UPDATE', [loanId]);
    const { rows: items } = await tx.query<{ id: string; bookCopyId: string }>(`SELECT i.id,i."bookCopyId" FROM library."LibraryLoanItem" i
      JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId" WHERE i."loanId"=$1 AND i.status IN ${OPEN_ITEMS}
      AND ($2::text IS NULL OR c."copyCode"=$2) ORDER BY c.id FOR UPDATE OF i,c`, [loanId, input.barcode ?? null]);
    if (!items.length) throw new LibraryError("Phiếu không còn sách để nhận trả.");
    await tx.query(`UPDATE library."LibraryLoanItem" SET status=$1::library."LoanStatus", "returnedDate"=now(), note=coalesce($2,note)
      WHERE id=ANY($3::text[])`, [input.disposition === "LOST" ? "LOST" : "RETURNED", input.note ?? null, items.map((i) => i.id)]);
    await tx.query(`UPDATE library."LibraryBookCopy" SET status=$1::library."BookCopyStatus", condition=coalesce($2,condition)
      WHERE id=ANY($3::text[])`, [input.disposition, input.note ?? null, items.map((i) => i.bookCopyId)]);
    const { rows: [left] } = await tx.query<{ open: number; lost: number }>(`SELECT count(*) FILTER(WHERE status IN ${OPEN_ITEMS})::int AS open,
      count(*) FILTER(WHERE status='LOST')::int AS lost FROM library."LibraryLoanItem" WHERE "loanId"=$1`, [loanId]);
    await tx.query(`UPDATE library."LibraryLoan" SET status=$2::library."LoanStatus", "returnedDate"=CASE WHEN $3::int=0 THEN now() END,
      "updatedAt"=now() WHERE id=$1`, [loanId, left.open ? "PARTIALLY_RETURNED" : left.lost ? "LOST" : "RETURNED", left.open]);
    await activity(tx, actor, input.disposition === "LOST" ? "LOST" : "CHECKIN", loanId, `${items.length} cuốn${input.note ? ` · ${input.note}` : ""}`);
    return items.length;
  });
}

export async function renew(loanId: string, actor: string, reader?: { studentId: string | null; borrowerId: string | null }) {
  await transaction(async (tx) => {
    const { rows: [loan] } = await tx.query<{ borrowerId: string; renewalCount: number; expired: boolean }>(`SELECT l."borrowerId",l."renewalCount",
      l."dueDate" < (now() AT TIME ZONE 'UTC') AS expired FROM library."LibraryLoan" l JOIN library."Borrower" b ON b.id=l."borrowerId"
      WHERE l.id=$1 AND l.status IN ${OPEN_LOANS} AND ($2::bool OR b."studentId"=$3 OR b.id=$4)`,
      [loanId, !reader, reader?.studentId ?? null, reader?.borrowerId ?? null]);
    if (!loan) throw new LibraryError("Phiếu mượn không còn mở.");
    const { policy } = await lockReader(tx, loan.borrowerId);
    const { rows: [locked] } = await tx.query<{ renewalCount: number; expired: boolean }>(`SELECT "renewalCount", "dueDate" < (now() AT TIME ZONE 'UTC') AS expired
      FROM library."LibraryLoan" WHERE id=$1 AND status IN ${OPEN_LOANS} FOR UPDATE`, [loanId]);
    if (!locked || locked.expired) throw new LibraryError("Phiếu đã đóng hoặc quá hạn. Vui lòng trả sách.");
    if (locked.renewalCount >= policy.maxRenewals) throw new LibraryError("Đã hết lượt gia hạn.");
    const { rows: titles } = await tx.query<{ id: string }>(`SELECT DISTINCT c."bookTitleId" id FROM library."LibraryLoanItem" i
      JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId" WHERE i."loanId"=$1 AND i.status IN ${OPEN_ITEMS}`, [loanId]);
    await lockTitles(tx, titles.map((t) => t.id));
    const { rowCount } = await tx.query(`SELECT 1 FROM library."Hold" WHERE "bookTitleId"=ANY($1::text[]) AND "borrowerId"<>$2
      AND status='WAITING' AND ("expiresAt" IS NULL OR "expiresAt">now()) LIMIT 1`, [titles.map((t) => t.id), loan.borrowerId]);
    if (rowCount) throw new LibraryError("Có bạn đọc khác đang đặt trước sách trong phiếu này.");
    await tx.query(`UPDATE library."LibraryLoan" SET "dueDate"="dueDate"+make_interval(days=>$2),"renewalCount"="renewalCount"+1,"updatedAt"=now() WHERE id=$1`, [loanId, policy.renewalDays]);
    await activity(tx, actor, "RENEW", loanId, `Thêm ${policy.renewalDays} ngày`);
  });
}

export async function placeHold(borrowerId: string, titleId: string, actor: string) {
  await transaction(async (tx) => {
    const { policy } = await lockReader(tx, borrowerId);
    await lockTitles(tx, [titleId]);
    const { rowCount } = await tx.query(`SELECT 1 FROM library."LibraryBookCopy" WHERE "bookTitleId"=$1 AND status IN ('AVAILABLE','BORROWED')`, [titleId]);
    if (!rowCount) throw new LibraryError("Đầu sách chưa có bản sao cho mượn.");
    await tx.query(`UPDATE library."Hold" SET status='EXPIRED',"closedAt"=now() WHERE "bookTitleId"=$1 AND status='WAITING' AND "expiresAt"<=now()`, [titleId]);
    const { rows: [alreadyOut] } = await tx.query(`SELECT 1 FROM library."LibraryLoanItem" i JOIN library."LibraryLoan" l ON l.id=i."loanId"
      JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId" WHERE c."bookTitleId"=$1 AND l."borrowerId"=$2 AND i.status IN ${OPEN_ITEMS} LIMIT 1`, [titleId, borrowerId]);
    if (alreadyOut) throw new LibraryError("Bạn đọc đang mượn đầu sách này.");
    const { rows: [hold] } = await tx.query<{ id: string }>(`INSERT INTO library."Hold" ("borrowerId","bookTitleId","expiresAt")
      VALUES ($1,$2,now()+make_interval(days=>$3)) ON CONFLICT ("borrowerId","bookTitleId") WHERE status='WAITING' DO NOTHING RETURNING id`,
      [borrowerId, titleId, policy.holdDays]);
    if (!hold) throw new LibraryError("Bạn đọc đã có lượt đặt trước đầu sách này.");
    await activity(tx, actor, "HOLD", hold.id);
  });
}

export async function cancelHold(id: string, actor: string, reader?: { studentId: string | null; borrowerId: string | null }) {
  await transaction(async (tx) => {
    const { rowCount } = await tx.query(`UPDATE library."Hold" h SET status='CANCELED',"closedAt"=now() FROM library."Borrower" b
      WHERE b.id=h."borrowerId" AND h.id=$1 AND h.status='WAITING' AND ($2::bool OR b."studentId"=$3 OR b.id=$4)`,
      [id, !reader, reader?.studentId ?? null, reader?.borrowerId ?? null]);
    if (!rowCount) throw new LibraryError("Lượt đặt trước đã đóng hoặc không thuộc tài khoản này.");
    await activity(tx, actor, "CANCEL_HOLD", id);
  });
}

export async function startInventory(label: string, actor: string) {
  return transaction(async (tx) => {
    const { rows: [session] } = await tx.query<{ id: string }>(`INSERT INTO library."Inventory" (label,"createdBy") VALUES ($1,$2) RETURNING id`, [label, actor]);
    await tx.query(`INSERT INTO library."InventoryItem" ("inventoryId","copyId","expectedStatus")
      SELECT $1,id,status FROM library."LibraryBookCopy" WHERE status IN ('AVAILABLE','REFERENCE','DAMAGED')`, [session.id]);
    await activity(tx, actor, "INVENTORY_OPEN", session.id, label);
    return session.id;
  });
}
export async function scanInventory(id: string, barcode: string, actor: string) {
  await transaction(async (tx) => {
    const { rowCount } = await tx.query('SELECT id FROM library."Inventory" WHERE id=$1 AND "closedAt" IS NULL FOR UPDATE', [id]);
    if (!rowCount) throw new LibraryError("Đợt kiểm kê đã đóng.");
    const result = await tx.query(`UPDATE library."InventoryItem" i SET "seenAt"=coalesce(i."seenAt",now()), "seenBy"=coalesce(i."seenBy",$3)
      FROM library."LibraryBookCopy" c WHERE i."copyId"=c.id AND c."copyCode"=$2 AND i."inventoryId"=$1`, [id, barcode, actor]);
    if (!result.rowCount) throw new LibraryError("Mã bản sao không thuộc danh sách đối chiếu của đợt này.");
  });
}
export async function closeInventory(id: string, actor: string) {
  await transaction(async (tx) => {
    const { rowCount } = await tx.query('UPDATE library."Inventory" SET "closedAt"=now() WHERE id=$1 AND "closedAt" IS NULL', [id]);
    if (!rowCount) throw new LibraryError("Đợt kiểm kê đã đóng.");
    await activity(tx, actor, "INVENTORY_CLOSE", id);
  });
}

export async function catalog(
  q: string,
  page: number,
  opts: { category?: string; onlyAvailable?: boolean } = {},
) {
  const category = opts.category?.trim() ?? "";
  const onlyAvailable = !!opts.onlyAvailable;
  return rows<{ id: string; title: string; author: string | null; isbn: string | null; category: string | null; classification: string | null; language: string | null;
    publisher: string | null; publishYear: number | null; shelfLocation: string | null; code: string | null; description: string | null; available: number; total: number }>(`
    SELECT t.*,
      count(c.id) FILTER(WHERE c.status <> 'WITHDRAWN')::int AS total,
      count(c.id) FILTER(WHERE c.status='AVAILABLE')::int AS available
    FROM library."LibraryBookTitle" t LEFT JOIN library."LibraryBookCopy" c ON c."bookTitleId"=t.id
    WHERE ($3='' OR t.category=$3)
      AND ($1='' OR concat_ws(' ',t.title,t.author,t.isbn,t.code,t.category,t.classification,t."shelfLocation") ILIKE '%'||$1||'%'
      OR EXISTS (SELECT 1 FROM library."LibraryBookCopy" a WHERE a."bookTitleId"=t.id AND a."copyCode"=$1))
    GROUP BY t.id
    HAVING (NOT $4::bool OR count(c.id) FILTER(WHERE c.status='AVAILABLE') > 0)
    ORDER BY t.title,t.id LIMIT 31 OFFSET $2`, [q, (page - 1) * 30, category, onlyAvailable]);
}
