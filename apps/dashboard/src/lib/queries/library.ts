import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";
import { fmtDay, vnDay } from "@/lib/dates";
import { pct, tally, type Bar } from "./common";

const OPEN = ["BORROWED", "PARTIALLY_RETURNED", "OVERDUE"] as const;

export async function library(f: Filters) {
  const now = new Date();
  const since6m = new Date(now.getFullYear(), now.getMonth() - 5, 1);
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
    prisma.libraryLoanItem.findMany({ where: { createdAt: { gte: new Date(now.getTime() - 90 * 86_400_000) } }, select: { bookCopy: { select: { bookTitle: { select: { title: true } } } } } }),
  ]);
  const overdue = active.filter((l) => l.dueDate < now);
  const byMonth = new Map<string, number>();
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); byMonth.set(`${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`, 0); }
  for (const l of recent) { const k = `${String(l.borrowedDate.getMonth() + 1).padStart(2, "0")}/${l.borrowedDate.getFullYear()}`; if (byMonth.has(k)) byMonth.set(k, byMonth.get(k)! + 1); }
  const status = (s: string) => copies.find((c) => c.status === s)?._count._all ?? 0;
  const totalCopies = copies.reduce((s, c) => s + c._count._all, 0);
  const row = (l: (typeof active)[number]) => ({
    code: l.loanCode ?? "—", student: l.student.fullName, studentCode: l.student.code, className: l.student.enrollments[0]?.schoolClass.className ?? "",
    books: l.items.map((i) => i.bookCopy.bookTitle.title).join("; "), borrowed: vnDay(l.borrowedDate), due: vnDay(l.dueDate),
    lateDays: Math.max(0, Math.floor((now.getTime() - l.dueDate.getTime()) / 86_400_000)),
  });
  return {
    titles, totalCopies, available: status("AVAILABLE"), borrowedCopies: status("BORROWED"), lost: status("LOST"),
    availableRate: pct(status("AVAILABLE"), totalCopies),
    active: active.length, overdue: overdue.length, overdueOver7: overdue.filter((l) => now.getTime() - l.dueDate.getTime() > 7 * 86_400_000).length,
    monthly: [...byMonth.entries()].map(([label, value]): Bar => ({ label, value })),
    topTitles: tally(items.map((i) => i.bookCopy.bookTitle.title), 8),
    overdueRows: overdue.map(row),
    dueSoon: active.filter((l) => l.dueDate >= now && l.dueDate.getTime() - now.getTime() <= 3 * 86_400_000).map(row),
  };
}
export const _fmtDay = fmtDay;
