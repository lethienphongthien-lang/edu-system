import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { addDays, vnDay, vnStart } from "@/lib/dates";
import { round, type Bar } from "./common";

const RATING: Record<string, string> = { TOT: "Tốt", KHA: "Khá", TB: "Trung bình", YEU: "Yếu" };

/** Thi đua theo lớp (EduConnect) và xếp loại nề nếp theo tiết. */
export async function emulation(f: Filters) {
  const today = vnDay();
  const from = addDays(today, -(f.days - 1));
  const [scores, logs] = await Promise.all([
    f.termId ? prisma.classEmulationScore.findMany({ where: { academicTermId: f.termId, schoolClass: classWhere(f) }, select: { periodLabel: true, totalScore: true, rank: true, schoolClass: { select: { className: true } } } }) : Promise.resolve([]),
    prisma.classPeriodLog.findMany({
      where: { logDate: { gte: vnStart(from), lt: vnStart(addDays(today, 1)) }, schoolClass: classWhere(f), conductRating: { not: null } },
      select: { conductRating: true, schoolClass: { select: { className: true } } },
    }),
  ]);
  const periods = [...new Set(scores.map((s) => s.periodLabel))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  const latest = periods[periods.length - 1] ?? null;
  const ranking = scores.filter((s) => s.periodLabel === latest).sort((a, b) => b.totalScore - a.totalScore).map((s, i) => ({ rank: s.rank ?? i + 1, className: s.schoolClass.className, score: round(s.totalScore, 1) }));
  const totals = new Map<string, number>();
  for (const s of scores) totals.set(s.schoolClass.className, (totals.get(s.schoolClass.className) ?? 0) + s.totalScore);
  const accumulated: Bar[] = [...totals.entries()].map(([label, value]) => ({ label, value: round(value, 1) })).sort((a, b) => b.value - a.value).slice(0, 12);

  const ratingBy = new Map<string, Record<string, number>>();
  const ratingAll: Record<string, number> = {};
  for (const l of logs) {
    const r = RATING[l.conductRating ?? ""] ?? l.conductRating ?? "?";
    ratingAll[r] = (ratingAll[r] ?? 0) + 1;
    const c = ratingBy.get(l.schoolClass.className) ?? {};
    c[r] = (c[r] ?? 0) + 1; ratingBy.set(l.schoolClass.className, c);
  }
  const weak = [...ratingBy.entries()].map(([className, c]) => {
    const n = Object.values(c).reduce((a, b) => a + b, 0);
    return { className, n, weak: c["Yếu"] ?? 0, weakRate: n ? ((c["Yếu"] ?? 0) / n) * 100 : 0, good: c["Tốt"] ?? 0 };
  }).sort((a, b) => b.weakRate - a.weakRate).slice(0, 10);
  return {
    latest, ranking, accumulated, periods: periods.length,
    ratingDistribution: ["Yếu", "Trung bình", "Khá", "Tốt"].map((label): Bar => ({ label, value: ratingAll[label] ?? 0 })), // thứ tự cố định thấp → cao
    weak, logged: logs.length,
  };
}
