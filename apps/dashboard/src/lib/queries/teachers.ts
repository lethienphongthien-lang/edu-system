import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { pct } from "./common";

export async function teachers(f: Filters) {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [list, assignments, scored, posts, invig] = await Promise.all([
    prisma.teacher.findMany({
      where: { user: { isActive: true } },
      select: { id: true, fullName: true, code: true, subjects: { select: { subject: { select: { subjectName: true } } } }, homeroomClasses: { where: { academicYearId: f.yearId }, select: { className: true } } },
      orderBy: { fullName: "asc" },
    }),
    f.termId ? prisma.classSubjectAssignment.findMany({ where: { academicTermId: f.termId, schoolClass: classWhere(f) }, select: { id: true, teacherId: true } }) : Promise.resolve([]),
    f.termId ? prisma.scoreEntry.groupBy({ by: ["assignmentId"], where: { academicTermId: f.termId } }) : Promise.resolve([]),
    prisma.lessonPost.findMany({ where: { createdAt: { gte: since }, ...(f.termId ? { assignment: { academicTermId: f.termId } } : {}) }, select: { assignment: { select: { teacherId: true } } } }),
    prisma.examInvigilation.groupBy({ by: ["teacherId"], _count: { _all: true } }),
  ]);
  const scoredSet = new Set(scored.map((s) => s.assignmentId));
  const postsBy = new Map<string, number>();
  for (const p of posts) postsBy.set(p.assignment.teacherId, (postsBy.get(p.assignment.teacherId) ?? 0) + 1);
  const invBy = new Map(invig.map((i) => [i.teacherId, i._count._all]));
  const rows = list.map((t) => {
    const mine = assignments.filter((a) => a.teacherId === t.id);
    const done = mine.filter((a) => scoredSet.has(a.id)).length;
    return {
      id: t.id, name: t.fullName, code: t.code,
      subjects: t.subjects.map((s) => s.subject.subjectName).join(", "),
      homeroom: t.homeroomClasses.map((c) => c.className).join(", "),
      assignments: mine.length, scored: done, progress: pct(done, mine.length),
      posts30: postsBy.get(t.id) ?? 0, invigilations: invBy.get(t.id) ?? 0,
    };
  });
  const teaching = rows.filter((r) => r.assignments > 0);
  return {
    total: rows.length, teaching: teaching.length, idle: rows.length - teaching.length,
    homeroom: rows.filter((r) => r.homeroom).length,
    noPosts: teaching.filter((r) => r.posts30 === 0).length,
    behind: teaching.filter((r) => r.progress < 50).length,
    rows,
  };
}
