import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { addDays, vnDay, vnStart, fmtDay } from "@/lib/dates";
import { avg, round, type Bar } from "./common";

const SHIFT: Record<string, string> = { MORNING: "Buổi sáng", AFTERNOON: "Buổi chiều" };

export async function classList(f: Filters) {
  const [classes, avgs] = await Promise.all([
    prisma.schoolClass.findMany({
      where: classWhere(f), orderBy: [{ gradeLevel: { sortOrder: "asc" } }, { className: "asc" }],
      select: { id: true, className: true, shift: true, gradeLevel: { select: { gradeName: true } }, homeroomTeacher: { select: { id: true, fullName: true } }, monitorStudent: { select: { fullName: true } }, room: { select: { roomName: true } }, _count: { select: { enrollments: true } } },
    }),
    f.termId ? prisma.subjectTermAverage.findMany({ where: { academicTermId: f.termId, assignment: { schoolClass: classWhere(f) } }, select: { averageValue: true, assignment: { select: { schoolClassId: true } } } }) : Promise.resolve([]),
  ]);
  const by = new Map<string, number[]>();
  for (const a of avgs) (by.get(a.assignment.schoolClassId) ?? by.set(a.assignment.schoolClassId, []).get(a.assignment.schoolClassId)!).push(a.averageValue);
  return classes.map((c) => ({ id: c.id, name: c.className, grade: c.gradeLevel.gradeName, shift: SHIFT[c.shift] ?? c.shift, homeroom: c.homeroomTeacher?.fullName ?? null, homeroomId: c.homeroomTeacher?.id ?? null, monitor: c.monitorStudent?.fullName ?? null, room: c.room?.roomName ?? null, students: c._count.enrollments, avg: avg(by.get(c.id) ?? []) }));
}

export async function classDetail(id: string, f: Filters) {
  const c = await prisma.schoolClass.findFirst({
    where: { id },
    select: {
      id: true, className: true, shift: true, academicYear: { select: { yearName: true } }, gradeLevel: { select: { gradeName: true } },
      homeroomTeacher: { select: { id: true, fullName: true } }, monitorStudent: { select: { fullName: true } }, room: { select: { roomName: true, capacity: true } },
      academicDeputies: { select: { student: { select: { fullName: true } } } },
      enrollments: { where: { academicYearId: f.yearId }, select: { student: { select: { id: true, fullName: true, code: true, gender: true } } } },
    },
  });
  if (!c) return null;
  const today = vnDay();
  const from = addDays(today, -(f.days - 1));
  const [avgs, assignments, absLogs] = await Promise.all([
    f.termId ? prisma.subjectTermAverage.findMany({ where: { academicTermId: f.termId, assignment: { schoolClassId: id } }, select: { studentId: true, averageValue: true, assignmentId: true, assignment: { select: { subject: { select: { subjectName: true } } } } } }) : Promise.resolve([]),
    f.termId ? prisma.classSubjectAssignment.findMany({ where: { academicTermId: f.termId, schoolClassId: id }, select: { id: true, subject: { select: { subjectName: true } }, teacher: { select: { id: true, fullName: true } }, _count: { select: { timetableSlots: true } } } }) : Promise.resolve([]),
    prisma.classPeriodLog.findMany({ where: { schoolClassId: id, logDate: { gte: vnStart(from), lt: vnStart(addDays(today, 1)) }, attendanceAbsentCount: { gt: 0 } }, select: { logDate: true, absences: { select: { studentId: true, excused: true } } } }),
  ]);
  const students = c.enrollments.map((e) => e.student);
  const subjects = [...new Map(avgs.map((a) => [a.assignmentId, a.assignment.subject.subjectName])).entries()].map(([aid, name]) => ({ aid, name })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const matrix = students.map((s) => {
    const mine = avgs.filter((a) => a.studentId === s.id);
    const cells = subjects.map((sub) => mine.find((a) => a.assignmentId === sub.aid)?.averageValue ?? null);
    return { id: s.id, name: s.fullName, code: s.code, cells, avg: avg(mine.map((a) => a.averageValue)) };
  }).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
  const subjectAvg: Bar[] = subjects.map((sub) => ({ label: sub.name, value: round(avg(avgs.filter((a) => a.assignmentId === sub.aid).map((a) => a.averageValue)) ?? 0) }));
  const dayAbs = new Map<string, Set<string>>();
  const perStudentDays = new Map<string, Set<string>>();
  for (const l of absLogs) for (const a of l.absences) { const d = vnDay(l.logDate); (dayAbs.get(d) ?? dayAbs.set(d, new Set()).get(d)!).add(a.studentId); (perStudentDays.get(a.studentId) ?? perStudentDays.set(a.studentId, new Set()).get(a.studentId)!).add(d); }
  const trend: Bar[] = Array.from({ length: f.days }, (_, i) => { const d = addDays(from, i); return { label: fmtDay(d), value: dayAbs.get(d)?.size ?? 0 }; });
  return {
    id: c.id, name: c.className, year: c.academicYear.yearName, grade: c.gradeLevel.gradeName, shift: SHIFT[c.shift] ?? c.shift,
    homeroom: c.homeroomTeacher, monitor: c.monitorStudent?.fullName ?? null, room: c.room, deputies: c.academicDeputies.map((d) => d.student.fullName),
    students: students.length, female: students.filter((s) => s.gender === "FEMALE").length, male: students.filter((s) => s.gender === "MALE").length,
    subjects, matrix, subjectAvg, classAvg: avg(avgs.map((a) => a.averageValue)),
    teaching: assignments.map((a) => ({ subject: a.subject.subjectName, teacher: a.teacher.fullName, teacherId: a.teacher.id, periods: a._count.timetableSlots, avg: avg(avgs.filter((x) => x.assignmentId === a.id).map((x) => x.averageValue)) })).sort((a, b) => a.subject.localeCompare(b.subject, "vi")),
    trend, absentStudents: [...perStudentDays.entries()].map(([sid, d]) => ({ id: sid, name: students.find((s) => s.id === sid)?.fullName ?? "?", days: d.size })).sort((a, b) => b.days - a.days).slice(0, 8),
  };
}
