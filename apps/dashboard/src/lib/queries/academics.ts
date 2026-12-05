import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { avg, bandCounts, pct, round, type Bar } from "./common";

type Row = { value: number; studentId: string; classId: string; className: string; grade: string; subject: string; teacherId: string; teacherName: string };

async function termRows(f: Filters): Promise<Row[]> {
  if (!f.termId) return [];
  const rows = await prisma.subjectTermAverage.findMany({
    where: { academicTermId: f.termId, assignment: { schoolClass: classWhere(f) } },
    select: {
      averageValue: true, studentId: true,
      assignment: { select: { subject: { select: { subjectName: true } }, teacher: { select: { id: true, fullName: true } }, schoolClass: { select: { id: true, className: true, gradeLevel: { select: { gradeName: true } } } } } },
    },
  });
  return rows.map((r) => ({
    value: r.averageValue, studentId: r.studentId, classId: r.assignment.schoolClass.id, className: r.assignment.schoolClass.className,
    grade: r.assignment.schoolClass.gradeLevel.gradeName, subject: r.assignment.subject.subjectName, teacherId: r.assignment.teacher.id, teacherName: r.assignment.teacher.fullName,
  }));
}

function groupAvg(rows: Row[], key: (r: Row) => string) {
  const m = new Map<string, number[]>();
  for (const r of rows) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r.value); }
  return [...m.entries()].map(([label, v]) => ({ label, avg: avg(v) ?? 0, n: v.length, below5: pct(v.filter((x) => x < 5).length, v.length) }));
}

export async function academics(f: Filters) {
  const rows = await termRows(f);
  const overall = avg(rows.map((r) => r.value));
  const byStudent = new Map<string, number[]>();
  for (const r of rows) (byStudent.get(r.studentId) ?? byStudent.set(r.studentId, []).get(r.studentId)!).push(r.value);
  const studentAvg = [...byStudent.entries()].map(([id, v]) => ({ id, avg: avg(v) ?? 0, n: v.length }));

  const classOf = new Map<string, string>();
  const enr = await prisma.studentClassEnrollment.findMany({ where: { academicYearId: f.yearId, schoolClass: classWhere(f) }, select: { studentId: true, schoolClass: { select: { className: true } } } });
  for (const e of enr) classOf.set(e.studentId, e.schoolClass.className);
  const names = await prisma.student.findMany({ where: { id: { in: studentAvg.map((s) => s.id) } }, select: { id: true, fullName: true, code: true } });
  const nameOf = new Map(names.map((n) => [n.id, n]));
  const withInfo = studentAvg.filter((s) => s.n >= 3).map((s) => ({ ...s, name: nameOf.get(s.id)?.fullName ?? "?", code: nameOf.get(s.id)?.code ?? null, className: classOf.get(s.id) ?? "" }));

  const subj = groupAvg(rows, (r) => r.subject).sort((a, b) => a.avg - b.avg);
  const cls = groupAvg(rows, (r) => r.className).sort((a, b) => a.avg - b.avg);
  const grade = groupAvg(rows, (r) => r.grade).sort((a, b) => a.label.localeCompare(b.label, "vi"));
  const toBar = (xs: { label: string; avg: number; n: number }[]): Bar[] => xs.map((x) => ({ label: x.label, value: round(x.avg), hint: `${x.n} điểm` }));

  // Tiến độ nhập điểm theo giáo viên
  const assignments = f.termId ? await prisma.classSubjectAssignment.findMany({
    where: { academicTermId: f.termId, schoolClass: classWhere(f) },
    select: { id: true, teacherId: true, teacher: { select: { fullName: true } }, subject: { select: { subjectName: true } }, schoolClass: { select: { className: true } } },
  }) : [];
  const scored = f.termId ? new Set((await prisma.scoreEntry.groupBy({ by: ["assignmentId"], where: { academicTermId: f.termId } })).map((s) => s.assignmentId)) : new Set<string>();
  const missing = assignments.filter((a) => !scored.has(a.id));

  // So sánh các học kỳ trong năm
  const termAvgs = await prisma.subjectTermAverage.groupBy({ by: ["academicTermId"], where: { assignment: { schoolClass: classWhere(f) } }, _avg: { averageValue: true } });
  const terms = await prisma.academicTerm.findMany({ where: { academicYearId: f.yearId }, orderBy: { startDate: "asc" } });
  const termCompare: Bar[] = terms.map((t) => ({ label: t.termName, value: round(termAvgs.find((x) => x.academicTermId === t.id)?._avg.averageValue ?? 0) })).filter((t) => t.value > 0);

  // Kết quả cuối năm
  const yearEnd = await prisma.yearEndResult.groupBy({ by: ["result"], where: { academicYearId: f.yearId, student: { enrollments: { some: { academicYearId: f.yearId, schoolClass: classWhere(f) } } } }, _count: { _all: true } });
  const RESULT: Record<string, string> = { LEN_LOP: "Lên lớp", O_LAI: "Ở lại lớp", THI_LAI: "Thi lại", CHUA_DU_DIEU_KIEN: "Chưa đủ điều kiện" };
  const unlockPending = await prisma.scoreUnlockRequest.count({ where: { status: "SUBMITTED" } });
  const termInfo = f.termId ? await prisma.academicTerm.findUnique({ where: { id: f.termId }, select: { isLocked: true, gradesHidden: true } }) : null;

  const enrolledTotal = await prisma.studentClassEnrollment.count({ where: { academicYearId: f.yearId, schoolClass: classWhere(f) } });
  return {
    total: rows.length, overall, enrolledTotal,
    studentsWithAvg: withInfo.length,
    distribution: bandCounts(rows.map((r) => r.value)),
    studentDistribution: bandCounts(withInfo.map((s) => s.avg)),
    bySubject: toBar(subj), subjectDetail: subj,
    byClass: toBar(cls), lowestClasses: toBar(cls.slice(0, 8)), highestClasses: toBar([...cls].reverse().slice(0, 8)),
    byGrade: toBar(grade),
    lowestStudents: [...withInfo].sort((a, b) => a.avg - b.avg).slice(0, 100),
    highestStudents: [...withInfo].sort((a, b) => b.avg - a.avg).slice(0, 10),
    atRisk: withInfo.filter((s) => s.avg < 5).sort((a, b) => a.avg - b.avg),
    progress: { done: assignments.length - missing.length, total: assignments.length },
    missing: missing.map((a) => ({ teacher: a.teacher.fullName, subject: a.subject.subjectName, className: a.schoolClass.className })),
    termCompare,
    yearEnd: yearEnd.map((y): Bar => ({ label: RESULT[y.result] ?? y.result, value: y._count._all })),
    unlockPending, termLocked: termInfo?.isLocked ?? false, gradesHidden: termInfo?.gradesHidden ?? false,
  };
}
export const _termRows = termRows;
