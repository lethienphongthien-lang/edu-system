import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";
import { avg } from "./common";

export async function teacherDetail(id: string, f: Filters) {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const t = await prisma.teacher.findUnique({
    where: { id },
    select: {
      id: true, code: true, fullName: true, gender: true, degree: true, startDate: true,
      subjects: { select: { subject: { select: { subjectName: true } } } },
      homeroomClasses: { where: { academicYearId: f.yearId }, select: { id: true, className: true, _count: { select: { enrollments: true } } } },
    },
  });
  if (!t) return null;
  const [assignments, scored, avgs, posts, invig] = await Promise.all([
    f.termId ? prisma.classSubjectAssignment.findMany({ where: { teacherId: id, academicTermId: f.termId, schoolClass: { academicYearId: f.yearId } }, select: { id: true, subject: { select: { subjectName: true } }, schoolClass: { select: { id: true, className: true, _count: { select: { enrollments: true } } } }, _count: { select: { timetableSlots: true } } } }) : Promise.resolve([]),
    f.termId ? prisma.scoreEntry.groupBy({ by: ["assignmentId"], where: { academicTermId: f.termId, assignment: { teacherId: id } }, _count: { _all: true } }) : Promise.resolve([]),
    f.termId ? prisma.subjectTermAverage.findMany({ where: { academicTermId: f.termId, assignment: { teacherId: id } }, select: { assignmentId: true, averageValue: true } }) : Promise.resolve([]),
    prisma.lessonPost.findMany({ where: { assignment: { teacherId: id }, createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: 10, select: { title: true, createdAt: true, assignment: { select: { subject: { select: { subjectName: true } }, schoolClass: { select: { className: true } } } } } }),
    prisma.examInvigilation.findMany({ where: { teacherId: id, examRoom: { paper: { endsAt: { gte: new Date() } } } }, select: { position: true, examRoom: { select: { label: true, paper: { select: { startsAt: true, endsAt: true, subject: { select: { subjectName: true } }, event: { select: { title: true } } } } } } } }),
  ]);
  const scoredSet = new Map(scored.map((s) => [s.assignmentId, s._count._all]));
  return {
    id: t.id, code: t.code, name: t.fullName, gender: t.gender, degree: t.degree, startDate: t.startDate,
    subjects: t.subjects.map((s) => s.subject.subjectName),
    homeroom: t.homeroomClasses.map((c) => ({ id: c.id, name: c.className, students: c._count.enrollments })),
    assignments: assignments.map((a) => ({ subject: a.subject.subjectName, classId: a.schoolClass.id, className: a.schoolClass.className, students: a.schoolClass._count.enrollments, periods: a._count.timetableSlots, entries: scoredSet.get(a.id) ?? 0, avg: avg(avgs.filter((x) => x.assignmentId === a.id).map((x) => x.averageValue)) })).sort((a, b) => a.className.localeCompare(b.className, "vi") || a.subject.localeCompare(b.subject, "vi")),
    posts: posts.map((p) => ({ title: p.title, at: p.createdAt, subject: p.assignment.subject.subjectName, className: p.assignment.schoolClass.className })),
    invigilations: invig.map((i) => ({ event: i.examRoom.paper.event.title, subject: i.examRoom.paper.subject.subjectName, room: i.examRoom.label, startsAt: i.examRoom.paper.startsAt, endsAt: i.examRoom.paper.endsAt })).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
  };
}
