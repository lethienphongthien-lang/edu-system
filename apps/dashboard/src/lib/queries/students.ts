import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { avg, round, type Bar } from "./common";
import { vnDay } from "@/lib/dates";

export const PAGE_SIZE = 20;

const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });
/** Tên gọi (từ cuối) rồi cả họ tên: cách xếp danh sách lớp thông thường ở Việt Nam. */
const givenName = (full: string) => full.trim().split(/\s+/).pop() ?? "";

/** Danh sách học sinh sắp theo khối → lớp (số tự nhiên: 10A2 trước 10A10) → tên → họ tên. */
export async function searchStudents(f: Filters, o: { q?: string; classId?: string; page: number }) {
  const where = {
    enrollments: { some: { academicYearId: f.yearId, schoolClass: { ...classWhere(f), ...(o.classId ? { id: o.classId } : {}) } } },
    ...(o.q ? { OR: [{ fullName: { contains: o.q, mode: "insensitive" as const } }, { code: { contains: o.q, mode: "insensitive" as const } }] } : {}),
  };
  // Bước 1: lấy gọn (id, tên, lớp) của mọi học sinh khớp để sắp đúng thứ tự (nghìn dòng, nhẹ).
  const all = await prisma.student.findMany({
    where,
    select: { id: true, fullName: true, enrollments: { where: { academicYearId: f.yearId }, select: { schoolClass: { select: { className: true, gradeLevel: { select: { sortOrder: true } } } } }, take: 1 } },
  });
  const key = (s: (typeof all)[number]) => ({ grade: s.enrollments[0]?.schoolClass.gradeLevel.sortOrder ?? 99, cls: s.enrollments[0]?.schoolClass.className ?? "", name: s.fullName });
  all.sort((a, b) => {
    const x = key(a), y = key(b);
    return x.grade - y.grade || collator.compare(x.cls, y.cls) || collator.compare(givenName(x.name), givenName(y.name)) || collator.compare(x.name, y.name);
  });
  const total = all.length;
  const ids = all.slice((o.page - 1) * PAGE_SIZE, o.page * PAGE_SIZE).map((s) => s.id);
  // Bước 2: nạp chi tiết cho đúng trang đang xem, giữ nguyên thứ tự đã sắp.
  const rows = await prisma.student.findMany({
    where: { id: { in: ids } },
    select: {
      id: true, fullName: true, code: true, gender: true, dob: true,
      enrollments: { where: { academicYearId: f.yearId }, select: { schoolClass: { select: { id: true, className: true } } }, take: 1 },
      subjectAverages: { where: f.termId ? { academicTermId: f.termId } : { id: "none" }, select: { averageValue: true } },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return {
    total, pages: Math.ceil(total / PAGE_SIZE),
    rows: ids.map((id) => byId.get(id)!).filter(Boolean).map((s) => ({ id: s.id, name: s.fullName, code: s.code, gender: s.gender, dob: s.dob, classId: s.enrollments[0]?.schoolClass.id ?? null, className: s.enrollments[0]?.schoolClass.className ?? "—", avg: avg(s.subjectAverages.map((a) => a.averageValue)) })),
  };
}

const GENDER: Record<string, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };

/** Hồ sơ học sinh để xem: không hiển thị số CCCD, địa chỉ hay điện thoại cá nhân. */
export async function studentDetail(id: string, f: Filters) {
  const s = await prisma.student.findUnique({
    where: { id },
    select: {
      id: true, code: true, fullName: true, gender: true, dob: true, guardianName: true, guardianRelation: true, guardianPhone: true,
      member: { select: { totalPoints: true, volunteerMinutes: true, isDoanVien: true, status: true, department: { select: { name: true } } } },
      enrollments: { where: { academicYearId: f.yearId }, select: { schoolClass: { select: { id: true, className: true, homeroomTeacher: { select: { fullName: true } } } } }, take: 1 },
    },
  });
  if (!s) return null;
  const [entries, avgs, absences, loans, yearEnd, terms] = await Promise.all([
    f.termId ? prisma.scoreEntry.findMany({ where: { studentId: id, academicTermId: f.termId }, orderBy: { createdAt: "asc" }, select: { scoreType: true, value: true, assignmentId: true, assignment: { select: { subject: { select: { subjectName: true } }, teacher: { select: { fullName: true } } } } } }) : Promise.resolve([]),
    prisma.subjectTermAverage.findMany({ where: { studentId: id }, select: { averageValue: true, academicTermId: true, assignmentId: true, assignment: { select: { subject: { select: { subjectName: true } } } } } }),
    prisma.classPeriodAbsence.findMany({ where: { studentId: id, log: { schoolClass: { academicYearId: f.yearId } } }, orderBy: { log: { logDate: "desc" } }, select: { excused: true, log: { select: { logDate: true, timetableSlot: { select: { periodNo: true, assignment: { select: { subject: { select: { subjectName: true } } } } } } } } } }),
    prisma.libraryLoan.findMany({ where: { studentId: id }, orderBy: { borrowedDate: "desc" }, take: 10, select: { borrowedDate: true, dueDate: true, returnedDate: true, status: true, items: { select: { bookCopy: { select: { bookTitle: { select: { title: true } } } } } } } }),
    prisma.yearEndResult.findMany({ where: { studentId: id }, select: { overallAverage: true, conductRank: true, result: true, absenceDays: true, academicYear: { select: { yearName: true, startDate: true } } } }),
    prisma.academicTerm.findMany({ where: { academicYearId: f.yearId }, orderBy: { startDate: "asc" }, select: { id: true, termName: true } }),
  ]);
  const bySubject = new Map<string, { subject: string; teacher: string; tx: number[]; gk: number[]; ck: number[]; avg: number | null }>();
  for (const e of entries) {
    const k = e.assignmentId;
    const r = bySubject.get(k) ?? { subject: e.assignment.subject.subjectName, teacher: e.assignment.teacher.fullName, tx: [], gk: [], ck: [], avg: null };
    (e.scoreType === "THUONG_XUYEN" ? r.tx : e.scoreType === "GIUA_KY" ? r.gk : r.ck).push(e.value);
    bySubject.set(k, r);
  }
  for (const a of avgs.filter((x) => x.academicTermId === f.termId)) {
    const r = bySubject.get(a.assignmentId) ?? { subject: a.assignment.subject.subjectName, teacher: "", tx: [], gk: [], ck: [], avg: null };
    r.avg = a.averageValue; bySubject.set(a.assignmentId, r);
  }
  const scores = [...bySubject.values()].sort((a, b) => a.subject.localeCompare(b.subject, "vi"));
  const termAvg: Bar[] = terms.map((t) => ({ label: t.termName, value: round(avg(avgs.filter((a) => a.academicTermId === t.id).map((a) => a.averageValue)) ?? 0) })).filter((t) => t.value > 0);
  const byMonth = new Map<string, number>();
  for (const a of absences) { const k = vnDay(a.log.logDate).slice(0, 7); byMonth.set(k, (byMonth.get(k) ?? 0) + 1); }
  const cls = s.enrollments[0]?.schoolClass ?? null;
  return {
    id: s.id, code: s.code, name: s.fullName, gender: s.gender ? GENDER[s.gender] ?? s.gender : null, dob: s.dob,
    guardian: s.guardianName ? `${s.guardianName}${s.guardianRelation ? ` (${s.guardianRelation})` : ""}` : null, guardianPhone: s.guardianPhone,
    classId: cls?.id ?? null, className: cls?.className ?? null, homeroom: cls?.homeroomTeacher?.fullName ?? null,
    youth: s.member ? { points: s.member.totalPoints, hours: round(s.member.volunteerMinutes / 60, 1), isDoanVien: s.member.isDoanVien, dept: s.member.department.name } : null,
    scores, overall: avg(scores.map((x) => x.avg).filter((x): x is number => x !== null)), termAvg,
    absences: { total: absences.length, excused: absences.filter((a) => a.excused).length, byMonth: [...byMonth.entries()].sort().slice(-6).map(([label, value]): Bar => ({ label: label.slice(5) + "/" + label.slice(0, 4), value })), recent: absences.slice(0, 15).map((a) => ({ date: a.log.logDate, period: a.log.timetableSlot.periodNo, subject: a.log.timetableSlot.assignment.subject.subjectName, excused: a.excused })) },
    loans: loans.map((l) => ({ books: l.items.map((i) => i.bookCopy.bookTitle.title).join("; "), borrowed: l.borrowedDate, due: l.dueDate, returned: l.returnedDate, status: l.status })),
    yearEnd: yearEnd.sort((a, b) => b.academicYear.startDate.getTime() - a.academicYear.startDate.getTime()),
  };
}
