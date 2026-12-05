import "server-only";
import { prisma } from "@/lib/prisma";
import { tally, type Bar } from "./common";

const ROLE: Record<string, string> = { ADMIN: "Quản trị", PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", HOMEROOM_TEACHER: "GV chủ nhiệm", SUBJECT_TEACHER: "GV bộ môn", LIBRARIAN: "Thủ thư", STUDENT: "Học sinh" };

export async function system() {
  const now = new Date();
  const d1 = new Date(now.getTime() - 86_400_000), d7 = new Date(now.getTime() - 7 * 86_400_000);
  const [errorsOpen, errorTop, jobs, jobsFailed, syncRecent, syncCount, users, locked, sessions, parents, sms, doanAudit] = await Promise.all([
    prisma.errorLog.count({ where: { status: "OPEN" } }),
    prisma.errorLog.findMany({ where: { status: "OPEN" }, orderBy: [{ lastSeenAt: "desc" }], take: 10, select: { source: true, message: true, route: true, count: true, lastSeenAt: true } }),
    prisma.job.groupBy({ by: ["status"], where: { createdAt: { gte: d7 } }, _count: { _all: true } }),
    prisma.job.findMany({ where: { status: "FAILED" }, orderBy: { createdAt: "desc" }, take: 10, select: { type: true, attempts: true, lastError: true, createdAt: true } }),
    prisma.syncIssue.findMany({ orderBy: { at: "desc" }, take: 10, select: { at: true, source: true, detail: true } }),
    prisma.syncIssue.count({ where: { at: { gte: d1 } } }),
    prisma.user.findMany({ where: { isActive: true }, select: { roles: true } }),
    prisma.user.count({ where: { lockedUntil: { gt: now } } }),
    prisma.userSession.count({ where: { lastSeenAt: { gte: d1 }, revokedAt: null } }),
    prisma.parentAccount.findMany({ select: { phoneVerifiedAt: true } }),
    prisma.smsLog.groupBy({ by: ["status"], where: { createdAt: { gte: d7 } }, _count: { _all: true } }),
    prisma.doanAuditLog.count({ where: { createdAt: { gte: d1 } } }),
  ]);
  return {
    errorsOpen, errorTop, jobsFailed, syncRecent, syncCount24: syncCount, locked, sessions24: sessions, doanAudit24: doanAudit,
    jobs: jobs.map((j): Bar => ({ label: j.status, value: j._count._all })).sort((a, b) => b.value - a.value),
    users: users.length,
    usersByRole: tally(users.flatMap((u) => u.roles.map((r) => ROLE[r] ?? r)), 10),
    parents: parents.length, parentsVerified: parents.filter((p) => p.phoneVerifiedAt).length,
    sms: sms.map((s): Bar => ({ label: s.status, value: s._count._all })).sort((a, b) => b.value - a.value),
  };
}
