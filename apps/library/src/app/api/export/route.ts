import { canManage, getViewer } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";

const loanColumns = ["Số phiếu", "Mã thẻ", "Bạn đọc", "Lớp", "Ngày mượn", "Hạn trả", "Ngày trả", "Mã bản sao", "Đầu sách", "Trạng thái"];
const loanQuery = `SELECT l."loanCode", b.code, b.name, b."className", l."borrowedDate", l."dueDate",
  i."returnedDate", c."copyCode", t.title, i.status::text status
  FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
  JOIN library."LibraryLoanItem" i ON i."loanId"=l.id
  JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId"
  JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"`;
const csvQueries = {
  loans: { columns: loanColumns, sql: `${loanQuery} ORDER BY l."borrowedDate" DESC,l.id,c."copyCode"` },
  overdue: { columns: loanColumns, sql: `${loanQuery}
    WHERE l.status IN ${OPEN_LOANS} AND i.status IN ('BORROWED','OVERDUE') AND l."dueDate"<now() AT TIME ZONE 'UTC'
    ORDER BY l."dueDate",l.id,c."copyCode"` },
  copies: { columns: ["Mã bản sao", "Đầu sách", "Mã đầu sách", "Vị trí", "Trạng thái", "Tình trạng", "Nguồn bổ sung", "Ngày nhập", "Đơn giá"],
    sql: `SELECT c."copyCode", t.title, t.code, t."shelfLocation", c.status::text status, c.condition, c."acquisitionSource", c."acquiredOn", c."acquisitionCost"
    FROM library."LibraryBookCopy" c JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" ORDER BY c."copyCode"` },
  inventory: { columns: ["Đợt kiểm kê", "Mã bản sao", "Đầu sách", "Vị trí", "Trạng thái đầu kỳ"],
    sql: `SELECT inv.label, c."copyCode", t.title, t."shelfLocation", i."expectedStatus"::text status
    FROM library."InventoryItem" i JOIN library."Inventory" inv ON inv.id=i."inventoryId"
    JOIN library."LibraryBookCopy" c ON c.id=i."copyId" JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
    WHERE i."inventoryId"=$1 AND i."seenAt" IS NULL ORDER BY c."copyCode"` },
} as const;

function cell(value: unknown) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? "");
  const escaped = /^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + escaped.replace(/"/g, '""') + '"';
}

export async function GET(request: Request) {
  const viewer = await getViewer();
  if (!viewer || !canManage(viewer)) return new Response("Cần quyền thủ thư.", { status: viewer ? 403 : 401 });
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") ?? "";
  if (!Object.hasOwn(csvQueries, kind)) return new Response("Không tìm thấy báo cáo.", { status: 404 });
  const id = params.get("id") ?? "";
  if (kind === "inventory" && (!id || id.length > 100)) return new Response("Chọn đợt kiểm kê.", { status: 400 });
  const { columns, sql } = csvQueries[kind as keyof typeof csvQueries];
  const data = await rows(sql, kind === "inventory" ? [id] : []);
  const content = [columns.map(cell).join(","), ...data.map((row) => Object.values(row).map(cell).join(","))].join("\r\n");
  return new Response("\uFEFF" + content, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="thu-vien-${kind}.csv"`,
    "Cache-Control": "private, no-store",
  } });
}
