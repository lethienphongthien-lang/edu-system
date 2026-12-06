import "server-only";
import { prisma } from "@/lib/prisma";
import { vnDay } from "@/lib/dates";
import { pct, round, tally, type Bar } from "./common";

const activeDept = { graduatedAt: null, deletedAt: null, isTeacher: false } as const;
const MONTHS = 6;

async function activeMemberScope() {
  const [schema] = await prisma.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regclass('directory.current_doan_roster') IS NOT NULL AS ready`;
  const active = { status: "ACTIVE", deletedAt: null } as const;
  if (!schema.ready) return active;
  const members = await prisma.$queryRaw<{ id: string }[]>`
    SELECT m.id FROM public."Member" m
    WHERE m.status='ACTIVE' AND m."deletedAt" IS NULL AND (
      EXISTS (SELECT 1 FROM directory.current_doan_roster r WHERE r.member_id=m.id)
      OR NOT EXISTS (SELECT 1 FROM directory.student s WHERE s."memberId"=m.id)
    )`;
  return { ...active, id: { in: members.map((m) => m.id) } };
}

/** Số liệu Cổng Đoàn (schema public). Chỉ đọc. */
export async function doan() {
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86_400_000);
  const d56 = new Date(now.getTime() - 56 * 86_400_000);
  const start6m = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1), 1);
  const active = await activeMemberScope();
  const [members, byDept, recentActs, upcoming, topPoints, viol, vol, volPending, feedbackNew, emulation, hours, regs, attCount] = await Promise.all([
    prisma.doanMember.groupBy({ by: ["isDoanVien"], where: active, _count: { _all: true } }),
    prisma.doanMember.groupBy({ by: ["departmentId"], where: { ...active, department: activeDept }, _count: { _all: true } }),
    prisma.doanActivity.findMany({
      where: { startAt: { gte: start6m, lte: now }, cancelledAt: null }, orderBy: { startAt: "desc" },
      select: { id: true, title: true, startAt: true, location: true, points: true, category: { select: { name: true } }, _count: { select: { attendances: true, registrations: true } } },
    }),
    prisma.doanActivity.findMany({ where: { startAt: { gt: now }, cancelledAt: null }, orderBy: { startAt: "asc" }, take: 8, select: { id: true, title: true, startAt: true, location: true, maxParticipants: true, _count: { select: { registrations: true } } } }),
    prisma.doanMember.findMany({ where: { ...active, department: activeDept }, orderBy: { totalPoints: "desc" }, take: 10, select: { fullName: true, code: true, totalPoints: true, department: { select: { name: true } } } }),
    prisma.doanViolation.findMany({ where: { recordedAt: { gte: d56 } }, select: { type: true, recordedAt: true, department: { select: { name: true } } } }),
    prisma.doanMember.aggregate({ where: { deletedAt: null }, _sum: { volunteerMinutes: true } }),
    prisma.doanVolunteerRequest.count({ where: { status: "PENDING" } }),
    prisma.doanFeedback.count({ where: { status: "NEW" } }),
    prisma.doanEmulationRecord.groupBy({ by: ["departmentId"], where: { recordedAt: { gte: d30 }, department: activeDept }, _sum: { points: true } }),
    prisma.doanMember.count({ where: { ...active, volunteerMinutes: { gt: 0 } } }),
    prisma.doanActivityRegistration.count({ where: { status: "REGISTERED", activity: { startAt: { gte: d30, lte: now } } } }),
    prisma.doanAttendance.count({ where: { activity: { startAt: { gte: d30, lte: now } } } }),
  ]);
  const depts = await prisma.doanDepartment.findMany({ where: { id: { in: [...byDept.map((b) => b.departmentId), ...emulation.map((e) => e.departmentId)] } }, select: { id: true, name: true } });
  const nameOf = new Map(depts.map((d) => [d.id, d.name]));
  const doanVien = members.find((m) => m.isDoanVien)?._count._all ?? 0;
  const thanhNien = members.find((m) => !m.isDoanVien)?._count._all ?? 0;

  const perMonth = new Map<string, number>();
  for (let i = MONTHS - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); perMonth.set(`${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`, 0); }
  for (const a of recentActs) { const k = `${String(a.startAt.getMonth() + 1).padStart(2, "0")}/${a.startAt.getFullYear()}`; if (perMonth.has(k)) perMonth.set(k, perMonth.get(k)! + 1); }

  const weeks: Bar[] = Array.from({ length: 8 }, (_, i) => {
    const end = now.getTime() - (7 - i) * 7 * 86_400_000, begin = end - 7 * 86_400_000;
    return { label: vnDay(new Date(begin)).slice(5).split("-").reverse().join("/"), value: viol.filter((v) => v.recordedAt.getTime() > begin && v.recordedAt.getTime() <= end).length };
  });
  const viol30 = viol.filter((v) => v.recordedAt >= d30);
  return {
    doanVien, thanhNien, total: doanVien + thanhNien, doanRate: pct(doanVien, doanVien + thanhNien),
    byDept: byDept.map((b): Bar => ({ label: nameOf.get(b.departmentId) ?? "?", value: b._count._all })).sort((a, b) => b.value - a.value).slice(0, 12),
    activities30: recentActs.filter((a) => a.startAt >= d30).length,
    perMonth: [...perMonth.entries()].map(([label, value]): Bar => ({ label, value })),
    attendanceRate30: pct(attCount, regs), attendance30: attCount, registrations30: regs,
    recent: recentActs.slice(0, 12).map((a) => ({ title: a.title, startAt: a.startAt, location: a.location, category: a.category.name, regs: a._count.registrations, att: a._count.attendances, rate: pct(a._count.attendances, a._count.registrations) })),
    upcoming,
    topPoints,
    volunteerHours: round((vol._sum.volunteerMinutes ?? 0) / 60, 1), volunteers: hours,
    violations30: viol30.length, violationWeeks: weeks,
    violationTypes: tally(viol30.map((v) => v.type), 8),
    violationDepts: tally(viol30.map((v) => v.department.name), 8),
    emulation: emulation.filter((e) => (e._sum.points ?? 0) !== 0).map((e): Bar => ({ label: nameOf.get(e.departmentId) ?? "?", value: e._sum.points ?? 0, hint: "điểm thi đua 30 ngày" })).sort((a, b) => b.value - a.value).slice(0, 10),
    volPending: volPending, feedbackNew,
  };
}
