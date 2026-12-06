import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";
import { fmtDay, vnDay } from "@/lib/dates";
import { pct, tally, type Bar } from "./common";

const OPEN = ["BORROWED", "PARTIALLY_RETURNED", "OVERDUE"] as const;
type CopyTotal = { status: string; _count: { _all: number } };
type Loan = { loanCode: string | null; borrowedDate: Date; dueDate: Date; name: string; code: string | null; className: string | null; books: string[] };
type LibraryData = [number, CopyTotal[], Loan[], { borrowedDate: Date }[], string[]];

async function fromLegacy(f: Filters, since6m: Date, since90d: Date): Promise<LibraryData> {
  const [titles, copies, active, recent, items] = await Promise.all([
    prisma.libraryBookTitle.count(),
    prisma.libraryBookCopy.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.libraryLoan.findMany({
      where: { status: { in: [...OPEN] }, returnedDate: null },
      orderBy: { dueDate: "asc" },
      select: {
        loanCode: true, borrowedDate: true, dueDate: true, status: true,
        student: { select: { fullName: true, code: true, enrollments: { where: { academicYearId: f.yearId }, select: { schoolClass: { select: { className: true } } }, take: 1 } } },
        items: { select: { bookCopy: { select: { bookTitle: { select: { title: true } } } } } },
      },
    }),
    prisma.libraryLoan.findMany({ where: { borrowedDate: { gte: since6m } }, select: { borrowedDate: true } }),
    prisma.libraryLoanItem.findMany({ where: { createdAt: { gte: since90d } }, select: { bookCopy: { select: { bookTitle: { select: { title: true } } } } } }),
  ]);
  return [titles, copies, active.map((l) => ({
    loanCode: l.loanCode, borrowedDate: l.borrowedDate, dueDate: l.dueDate,
    name: l.student.fullName, code: l.student.code, className: l.student.enrollments[0]?.schoolClass.className ?? null,
    books: l.items.map((i) => i.bookCopy.bookTitle.title),
  })), recent, items.map((i) => i.bookCopy.bookTitle.title)];
}

async function fromLibrary(f: Filters, since6m: Date, since90d: Date): Promise<LibraryData> {
  const [titles, copies, active, recent, items] = await Promise.all([
    prisma.$queryRaw<{ count: number }[]>`SELECT count(*)::int count FROM library."LibraryBookTitle"`,
    prisma.$queryRaw<{ status: string; count: number }[]>`
      SELECT status::text, count(*)::int count FROM library."LibraryBookCopy" GROUP BY status`,
    prisma.$queryRaw<Loan[]>`
      SELECT l."loanCode", l."borrowedDate", l."dueDate", b.name, b.code,
        CASE WHEN b."studentId" IS NULL THEN b."className" ELSE c."className" END AS "className",
        ARRAY(SELECT t.title FROM library."LibraryLoanItem" i
          JOIN library."LibraryBookCopy" cp ON cp.id=i."bookCopyId"
          JOIN library."LibraryBookTitle" t ON t.id=cp."bookTitleId"
          WHERE i."loanId"=l.id ORDER BY i."createdAt",i.id) AS books
      FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      LEFT JOIN directory.enrollment e ON e."studentId"=b."studentId" AND e."academicYearId"=${f.yearId}
      LEFT JOIN directory.school_class c ON c.id=e."schoolClassId"
      WHERE l.status IN ('BORROWED','PARTIALLY_RETURNED','OVERDUE') AND l."returnedDate" IS NULL
      ORDER BY l."dueDate",l.id`,
    prisma.$queryRaw<{ borrowedDate: Date }[]>`
      SELECT "borrowedDate" FROM library."LibraryLoan" WHERE "borrowedDate">=${since6m}`,
    prisma.$queryRaw<{ title: string }[]>`
      SELECT t.title FROM library."LibraryLoanItem" i JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId"
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE i."createdAt">=${since90d}`,
  ]);
  return [titles[0].count, copies.map((c) => ({ status: c.status, _count: { _all: c.count } })), active, recent, items.map((i) => i.title)];
}

export async function library(f: Filters) {
  const now = new Date();
  const since6m = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const since90d = new Date(now.getTime() - 90 * 86_400_000);
  const [schema] = await prisma.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regclass('library."BorrowerView"') IS NOT NULL AND to_regclass('directory.enrollment') IS NOT NULL AS ready`;
  const [titles, copies, active, recent, items] = await (schema.ready ? fromLibrary : fromLegacy)(f, since6m, since90d);
  const overdue = active.filter((l) => l.dueDate < now);
  const byMonth = new Map<string, number>();
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); byMonth.set(`${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`, 0); }
  for (const l of recent) { const k = `${String(l.borrowedDate.getMonth() + 1).padStart(2, "0")}/${l.borrowedDate.getFullYear()}`; if (byMonth.has(k)) byMonth.set(k, byMonth.get(k)! + 1); }
  const status = (s: string) => copies.find((c) => c.status === s)?._count._all ?? 0;
  const totalCopies = copies.reduce((s, c) => s + c._count._all, 0);
  const row = (l: (typeof active)[number]) => ({
    code: l.loanCode ?? "—", student: l.name, studentCode: l.code, className: l.className ?? "",
    books: l.books.join("; "), borrowed: vnDay(l.borrowedDate), due: vnDay(l.dueDate),
    lateDays: Math.max(0, Math.floor((now.getTime() - l.dueDate.getTime()) / 86_400_000)),
  });
  return {
    titles, totalCopies, available: status("AVAILABLE"), borrowedCopies: status("BORROWED"), lost: status("LOST"),
    copyStates: [
      { label: "Trên kệ", value: status("AVAILABLE") }, { label: "Đang mượn", value: status("BORROWED") },
      { label: "Mất", value: status("LOST") }, { label: "Hư hỏng", value: status("DAMAGED") },
      { label: "Đọc tại chỗ", value: status("REFERENCE") }, { label: "Thanh lý", value: status("WITHDRAWN") },
    ].filter(({ value }) => value > 0),
    availableRate: pct(status("AVAILABLE"), totalCopies),
    active: active.length, overdue: overdue.length, overdueOver7: overdue.filter((l) => now.getTime() - l.dueDate.getTime() > 7 * 86_400_000).length,
    monthly: [...byMonth.entries()].map(([label, value]): Bar => ({ label, value })),
    topTitles: tally(items, 8),
    overdueRows: overdue.map(row),
    dueSoon: active.filter((l) => l.dueDate >= now && l.dueDate.getTime() - now.getTime() <= 3 * 86_400_000).map(row),
  };
}
export const _fmtDay = fmtDay;
