import "server-only";
import { prisma } from "@/lib/prisma";
import { addDays, vnDay, vnStart } from "@/lib/dates";

export type Bar = { label: string; value: number; hint?: string };

/** Năm học và học kỳ đang diễn ra (không có thì lấy gần nhất). */
export async function currentPeriod() {
  const now = new Date();
  const year = (await prisma.academicYear.findFirst({ where: { startDate: { lte: now }, endDate: { gte: now } } }))
    ?? (await prisma.academicYear.findFirst({ orderBy: { startDate: "desc" } }));
  if (!year) return null;
  const terms = await prisma.academicTerm.findMany({ where: { academicYearId: year.id }, orderBy: { startDate: "asc" } });
  const term = terms.find((t) => t.startDate <= now && t.endDate >= now) ?? terms[terms.length - 1] ?? null;
  return { year, term };
}

export async function schoolSummary(yearId: string) {
  const [students, classes, teachers] = await Promise.all([
    prisma.studentClassEnrollment.count({ where: { academicYearId: yearId } }),
    prisma.schoolClass.count({ where: { academicYearId: yearId } }),
    prisma.teacher.count({ where: { user: { isActive: true } } }),
  ]);
  return { students, classes, teachers };
}

/** Chuyên cần: số học sinh vắng (tính theo học sinh, không theo tiết) hôm nay và 7 ngày gần nhất, cùng lớp vắng nhiều nhất. */
export async function attendance(students: number) {
  const today = vnDay();
  const from = addDays(today, -6);
  const logs = await prisma.classPeriodLog.findMany({
    where: { logDate: { gte: vnStart(from), lt: vnStart(addDays(today, 1)) }, attendanceAbsentCount: { gt: 0 } },
    select: { logDate: true, schoolClass: { select: { className: true } }, absences: { select: { studentId: true, excused: true } } },
  });
  const byDay = new Map<string, Set<string>>();
  const byClass = new Map<string, Set<string>>();
  let unexcusedToday = new Set<string>();
  for (const l of logs) {
    const day = vnDay(l.logDate);
    for (const a of l.absences) {
      if (!byDay.has(day)) byDay.set(day, new Set());
      byDay.get(day)!.add(a.studentId);
      if (!byClass.has(l.schoolClass.className)) byClass.set(l.schoolClass.className, new Set());
      byClass.get(l.schoolClass.className)!.add(a.studentId);
      if (day === today && !a.excused) unexcusedToday.add(a.studentId);
    }
  }
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const trend: Bar[] = days.map((d) => ({ label: d, value: byDay.get(d)?.size ?? 0 }));
  const todayCount = byDay.get(today)?.size ?? 0;
  const worstClasses: Bar[] = [...byClass.entries()]
    .map(([label, set]) => ({ label, value: set.size, hint: "học sinh có vắng trong 7 ngày" }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "vi"))
    .slice(0, 8);
  return {
    today: todayCount,
    unexcusedToday: unexcusedToday.size,
    rate: students ? (todayCount / students) * 100 : 0,
    trend,
    worstClasses,
  };
}

/** Học lực kỳ hiện tại: phân bố điểm trung bình môn, lớp thấp nhất, tiến độ nhập điểm. */
export async function academics(termId: string) {
  const bands = [
    { label: "Dưới 3.5", gte: 0, lt: 3.5 },
    { label: "3.5 – dưới 5", gte: 3.5, lt: 5 },
    { label: "5 – dưới 6.5", gte: 5, lt: 6.5 },
    { label: "6.5 – dưới 8", gte: 6.5, lt: 8 },
    { label: "Từ 8 trở lên", gte: 8, lt: 11 },
  ];
  const [counts, avgs, totalAssignments, scored] = await Promise.all([
    Promise.all(bands.map((b) => prisma.subjectTermAverage.count({ where: { academicTermId: termId, averageValue: { gte: b.gte, lt: b.lt } } }))),
    prisma.subjectTermAverage.findMany({
      where: { academicTermId: termId },
      select: { averageValue: true, assignment: { select: { schoolClass: { select: { className: true } } } } },
    }),
    prisma.classSubjectAssignment.count({ where: { academicTermId: termId } }),
    prisma.scoreEntry.groupBy({ by: ["assignmentId"], where: { academicTermId: termId } }),
  ]);
  const distribution: Bar[] = bands.map((b, i) => ({ label: b.label, value: counts[i] }));
  const perClass = new Map<string, { sum: number; n: number }>();
  for (const a of avgs) {
    const k = a.assignment.schoolClass.className;
    const c = perClass.get(k) ?? { sum: 0, n: 0 };
    c.sum += a.averageValue; c.n++;
    perClass.set(k, c);
  }
  const lowestClasses: Bar[] = [...perClass.entries()]
    .map(([label, c]) => ({ label, value: Math.round((c.sum / c.n) * 100) / 100, hint: "điểm trung bình các môn" }))
    .sort((a, b) => a.value - b.value || a.label.localeCompare(b.label, "vi"))
    .slice(0, 6);
  const overall = avgs.length ? avgs.reduce((s, a) => s + a.averageValue, 0) / avgs.length : null;
  return {
    distribution, lowestClasses, overall,
    totalMarks: avgs.length,
    entering: { done: scored.length, total: totalAssignments },
  };
}

/** Một số chỉ số của Đoàn (schema public): đoàn viên, hoạt động, vi phạm và thi đua 30 ngày qua. */
export async function doan() {
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 86_400_000);
  const activeDept = { graduatedAt: null, deletedAt: null, isTeacher: false } as const;
  const [doanVien, thanhNien, activities, checkins, upcoming, violations, violationTypes, emulation] = await Promise.all([
    prisma.doanMember.count({ where: { isDoanVien: true, status: "ACTIVE", deletedAt: null } }),
    prisma.doanMember.count({ where: { isDoanVien: false, status: "ACTIVE", deletedAt: null } }),
    prisma.doanActivity.count({ where: { startAt: { gte: since, lte: now }, cancelledAt: null } }),
    prisma.doanAttendance.count({ where: { checkedInAt: { gte: since } } }),
    prisma.doanActivity.findMany({ where: { startAt: { gt: now }, cancelledAt: null }, orderBy: { startAt: "asc" }, take: 5, select: { id: true, title: true, startAt: true, location: true } }),
    prisma.doanViolation.count({ where: { recordedAt: { gte: since } } }),
    prisma.doanViolation.groupBy({ by: ["type"], where: { recordedAt: { gte: since } }, _count: { _all: true }, orderBy: { _count: { type: "desc" } }, take: 5 }),
    prisma.doanEmulationRecord.groupBy({ by: ["departmentId"], where: { recordedAt: { gte: since }, department: activeDept }, _sum: { points: true } }),
  ]);
  const top = emulation.filter((e) => (e._sum.points ?? 0) !== 0).sort((a, b) => (b._sum.points ?? 0) - (a._sum.points ?? 0)).slice(0, 5);
  const depts = await prisma.doanDepartment.findMany({ where: { id: { in: top.map((t) => t.departmentId) } }, select: { id: true, name: true } });
  const nameOf = new Map(depts.map((d) => [d.id, d.name]));
  return {
    doanVien, thanhNien, activities, checkins, upcoming, violations,
    violationTypes: violationTypes.map((v): Bar => ({ label: v.type, value: v._count._all })),
    emulation: top.map((t): Bar => ({ label: nameOf.get(t.departmentId) ?? "?", value: t._sum.points ?? 0, hint: "điểm thi đua" })),
  };
}
