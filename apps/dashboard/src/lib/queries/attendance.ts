import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { addDays, fmtDay, vnDay, vnStart } from "@/lib/dates";
import { addToSet, pct, round, tally, type Bar } from "./common";

const WEEKDAY = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export async function enrolled(f: Filters) {
  return prisma.studentClassEnrollment.count({ where: { academicYearId: f.yearId, schoolClass: classWhere(f) } });
}

/** Chuyên cần trong `days` ngày gần nhất. "Vắng" tính theo học sinh có ít nhất một tiết vắng trong ngày. */
export async function attendance(f: Filters) {
  const today = vnDay();
  const from = addDays(today, -(f.days - 1));
  const [students, logs, logsToday] = await Promise.all([
    enrolled(f),
    prisma.classPeriodLog.findMany({
      where: { logDate: { gte: vnStart(from), lt: vnStart(addDays(today, 1)) }, schoolClass: classWhere(f), attendanceAbsentCount: { gt: 0 } },
      select: {
        logDate: true, schoolClassId: true,
        schoolClass: { select: { className: true, gradeLevel: { select: { gradeName: true } } } },
        timetableSlot: { select: { periodNo: true } },
        absences: { select: { studentId: true, excused: true, student: { select: { fullName: true, code: true } } } },
      },
    }),
    prisma.classPeriodLog.count({ where: { logDate: { gte: vnStart(today), lt: vnStart(addDays(today, 1)) }, schoolClass: classWhere(f) } }),
  ]);

  const byDay = new Map<string, Set<string>>();
  const byClass = new Map<string, Set<string>>();
  const byGrade = new Map<string, Set<string>>();
  const perStudent = new Map<string, { name: string; code: string | null; className: string; periods: number; unexcused: number; days: Set<string> }>();
  const weekdayCount: string[] = [];
  const periodCount: string[] = [];
  let excused = 0, unexcused = 0;
  for (const l of logs) {
    const day = vnDay(l.logDate);
    const wd = WEEKDAY[new Date(`${day}T12:00:00+07:00`).getDay()];
    for (const a of l.absences) {
      addToSet(byDay, day, a.studentId);
      addToSet(byClass, l.schoolClass.className, a.studentId);
      addToSet(byGrade, l.schoolClass.gradeLevel.gradeName, a.studentId);
      weekdayCount.push(wd);
      periodCount.push(`Tiết ${l.timetableSlot.periodNo}`);
      if (a.excused) excused++; else unexcused++;
      const s = perStudent.get(a.studentId) ?? { name: a.student.fullName, code: a.student.code, className: l.schoolClass.className, periods: 0, unexcused: 0, days: new Set<string>() };
      s.periods++; if (!a.excused) s.unexcused++; s.days.add(day);
      perStudent.set(a.studentId, s);
    }
  }
  const days = Array.from({ length: f.days }, (_, i) => addDays(from, i));
  const trend: Bar[] = days.map((d) => ({ label: fmtDay(d), value: byDay.get(d)?.size ?? 0 }));
  const dailyAvg = trend.reduce((s, t) => s + t.value, 0) / f.days;
  const classSizes = await prisma.studentClassEnrollment.groupBy({ by: ["schoolClassId"], where: { academicYearId: f.yearId, schoolClass: classWhere(f) }, _count: { _all: true } });
  const classNames = await prisma.schoolClass.findMany({ where: classWhere(f), select: { id: true, className: true } });
  const sizeOf = new Map(classSizes.map((c) => [classNames.find((n) => n.id === c.schoolClassId)?.className ?? "", c._count._all]));
  const classRate: Bar[] = [...byClass.entries()]
    .map(([label, set]) => ({ label, value: round(pct(set.size, sizeOf.get(label) ?? 0), 1), hint: `${set.size}/${sizeOf.get(label) ?? "?"} học sinh có vắng` }))
    .sort((a, b) => b.value - a.value).slice(0, 12);
  const top = [...perStudent.entries()].map(([id, s]) => ({ id, ...s, dayCount: s.days.size })).sort((a, b) => b.dayCount - a.dayCount || b.periods - a.periods);
  return {
    students, from, today,
    absentToday: byDay.get(today)?.size ?? 0,
    rateToday: pct(byDay.get(today)?.size ?? 0, students),
    dailyAvg, rateAvg: pct(dailyAvg, students),
    excused, unexcused,
    loggedToday: logsToday,
    trend,
    byGrade: [...byGrade.entries()].map(([label, s]) => ({ label, value: s.size })).sort((a, b) => a.label.localeCompare(b.label, "vi")),
    classRate,
    byWeekday: WEEKDAY.slice(1).concat(WEEKDAY[0]).map((label) => ({ label, value: weekdayCount.filter((w) => w === label).length })).filter((b) => b.label !== "Chủ nhật" || b.value > 0),
    byPeriod: tally(periodCount, 12).sort((a, b) => a.label.localeCompare(b.label, "vi", { numeric: true })),
    topStudents: top.slice(0, 200),
    allStudents: top,
  };
}
