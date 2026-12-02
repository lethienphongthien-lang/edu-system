import "server-only";

import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { getChallengeSessionUserId, getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { homeroomDepartments } from "./edu-integration";

export const getChallengeViewer = cache(async () => {
  const session = await getCurrentUser();
  const userId = session?.id ?? await getChallengeSessionUserId();
  if (!userId || session?.mustChangePassword) return null;

  const user = await db.user.findUnique({
    where: { id: userId, status: "ACTIVE", mustChangePassword: false },
    select: {
      id: true, fullName: true, role: true,
      member: { select: { departmentId: true, deletedAt: true, status: true, department: { select: { isTeacher: true, graduatedAt: true, deletedAt: true } } } },
    },
  });
  if (!user || (!session && user.role !== "EXTERNAL")) return null;

  const member = user.member;
  const student = !!member && member.status === "ACTIVE" && !member.deletedAt &&
    !member.department.isTeacher && !member.department.graduatedAt && !member.department.deletedAt;
  const departments = student ? [] : await homeroomDepartments(user.id);
  if (!session && !departments.length) return null;

  return {
    id: user.id, name: user.fullName, isAdmin: user.role === "ADMIN", isGuestTeacher: !session,
    canSubmit: student || departments.length > 0, studentDepartmentId: student ? member.departmentId : null, departments,
  };
});

export type ChallengeViewer = NonNullable<Awaited<ReturnType<typeof getChallengeViewer>>>;

export function reviewableChallengeEntries(viewer: ChallengeViewer): Prisma.ChallengeSubmissionWhereInput {
  return viewer.isAdmin ? {} : {
    author: { member: { departmentId: { in: viewer.departments }, status: "ACTIVE", deletedAt: null } },
  };
}
