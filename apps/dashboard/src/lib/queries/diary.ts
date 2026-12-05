import "server-only";
import { prisma } from "@/lib/prisma";
import { classWhere, type Filters } from "@/lib/filters";
import { addDays, fmtDay, vnDay, vnStart } from "@/lib/dates";
import { round, type Bar } from "./common";

const RATING: Record<string, string> = { TOT: "Tốt", KHA: "Khá", TB: "Trung bình", YEU: "Yếu" };
const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
/** Thứ trong tuần theo quy ước thời khóa biểu: 2 = Thứ 2 … 7 = Thứ 7; Chủ nhật = 0 (nghỉ). */
const dowOf = (day: string) => { const g = new Date(`${day}T12:00:00+07:00`).getDay(); return g === 0 ? 0 : g + 1; };

/**
 * Sổ đầu bài: tiết của thời khóa biểu so với bản ghi tiết học (ClassPeriodLog) của đúng ngày đó. Cùng cách tính như EduConnect:
 * "đã ghi sổ" = có bản ghi cho tiết và ngày đó; hôm nay "chưa ghi" gồm cả tiết chưa diễn ra.
 */
export async function diary(f: Filters, o: { date?: string; classId?: string }) {
  const today = vnDay();
  const empty = { date: o.date ?? today, today, dow: 0, hasTimetable: false, rows: [] as DiaryRow[], total: 0, logged: 0, missing: 0, pct: null as number | null, absent: 0, classesFull: 0, classes: 0, ratings: [] as Bar[], trend: [] as Bar[], teachers: [] as Bar[], lowTeachers: [] as { name: string; total: number; logged: number; pct: number }[], classesLow: [] as Bar[] };
  if (!f.termId) return empty;
  const versions = await prisma.timetableVersion.findMany({ where: { academicTermId: f.termId }, orderBy: { startsOn: "desc" }, select: { id: true, startsOn: true, endsOn: true } });
  if (!versions.length) return empty;
  const inForce = (d: Date) => versions.find((x) => x.startsOn <= d && (!x.endsOn || x.endsOn >= d)) ?? versions[versions.length - 1];
  const cw = { ...classWhere(f), ...(o.classId ? { id: o.classId } : {}) };
  const slots = await prisma.timetableSlot.findMany({
    where: { versionId: inForce(new Date()).id, schoolClass: cw },
    select: { id: true, dayOfWeek: true, periodNo: true, schoolClass: { select: { id: true, className: true, gradeLevel: { select: { sortOrder: true } } } }, room: { select: { roomName: true } }, assignment: { select: { subject: { select: { subjectName: true } }, teacher: { select: { id: true, fullName: true } } } } },
  });
  if (!slots.length) return empty;

  // Ngày mặc định: ngày học gần nhất (không quá hôm nay) có tiết trong thời khóa biểu.
  const dows = new Set(slots.map((s) => s.dayOfWeek));
  let date = o.date && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : today;
  if (!o.date) for (let i = 0; i < 14 && !dows.has(dowOf(date)); i++) date = addDays(date, -1);
  const dow = dowOf(date);

  const windowStart = addDays(date, -(f.days - 1));
  const logs = await prisma.classPeriodLog.findMany({
    where: { timetableSlotId: { in: slots.map((s) => s.id) }, logDate: { gte: vnStart(windowStart), lt: vnStart(addDays(date, 1)) } },
    select: { timetableSlotId: true, logDate: true, lessonTitle: true, note: true, conductRating: true, attendanceAbsentCount: true },
  });
  const logKey = (slotId: string, day: string) => `${slotId}|${day}`;
  const logOf = new Map(logs.map((l) => [logKey(l.timetableSlotId, vnDay(l.logDate)), l]));

  // Các dòng của ngày đang xem
  const rows: DiaryRow[] = slots.filter((s) => s.dayOfWeek === dow).map((s) => {
    const l = logOf.get(logKey(s.id, date));
    return { period: s.periodNo, classId: s.schoolClass.id, className: s.schoolClass.className, grade: s.schoolClass.gradeLevel.sortOrder, subject: s.assignment.subject.subjectName, teacher: s.assignment.teacher.fullName, room: s.room.roomName, logged: !!l, title: l?.lessonTitle ?? null, note: l?.note ?? null, rating: l?.conductRating ? RATING[l.conductRating] ?? l.conductRating : null, absent: l?.attendanceAbsentCount ?? 0 };
  }).sort((a, b) => a.period - b.period || a.grade - b.grade || collator.compare(a.className, b.className));
  const total = rows.length, logged = rows.filter((r) => r.logged).length;

  // Theo từng ngày trong khoảng (bỏ hôm nay vì chưa kết thúc) để tính xu hướng và tỷ lệ theo giáo viên, lớp.
  const trend: Bar[] = [];
  const byTeacher = new Map<string, { name: string; total: number; logged: number }>();
  const byClass = new Map<string, { name: string; total: number; logged: number }>();
  for (let i = 0; i < f.days; i++) {
    const d = addDays(windowStart, i);
    if (d >= today) continue;
    const ds = slots.filter((s) => s.dayOfWeek === dowOf(d));
    if (!ds.length) continue;
    let ok = 0;
    for (const s of ds) {
      const done = logOf.has(logKey(s.id, d)); if (done) ok++;
      const t = byTeacher.get(s.assignment.teacher.id) ?? { name: s.assignment.teacher.fullName, total: 0, logged: 0 }; t.total++; if (done) t.logged++; byTeacher.set(s.assignment.teacher.id, t);
      const c = byClass.get(s.schoolClass.id) ?? { name: s.schoolClass.className, total: 0, logged: 0 }; c.total++; if (done) c.logged++; byClass.set(s.schoolClass.id, c);
    }
    trend.push({ label: fmtDay(d), value: round((ok / ds.length) * 100, 0), hint: `${ok}/${ds.length} tiết` });
  }
  const teacherList = [...byTeacher.values()].map((t) => ({ ...t, pct: round((t.logged / t.total) * 100, 0) })).sort((a, b) => a.pct - b.pct || b.total - a.total);
  const ratingCount = new Map<string, number>();
  for (const r of rows) if (r.rating) ratingCount.set(r.rating, (ratingCount.get(r.rating) ?? 0) + 1);
  const classIds = new Set(rows.map((r) => r.classId));
  return {
    date, today, dow, hasTimetable: true, rows, total, logged, missing: total - logged,
    pct: total ? round((logged / total) * 100, 0) : null,
    absent: rows.reduce((s, r) => s + r.absent, 0),
    classes: classIds.size,
    classesFull: [...classIds].filter((id) => rows.filter((r) => r.classId === id).every((r) => r.logged)).length,
    ratings: ["Yếu", "Trung bình", "Khá", "Tốt"].map((label): Bar => ({ label, value: ratingCount.get(label) ?? 0 })), // thứ tự cố định thấp → cao để màu đúng ngữ nghĩa
    trend,
    teachers: teacherList.slice(0, 10).map((t): Bar => ({ label: t.name, value: t.pct, hint: `${t.logged}/${t.total} tiết đã ghi sổ` })),
    lowTeachers: teacherList.filter((t) => t.pct < 100),
    classesLow: [...byClass.values()].map((c) => ({ label: c.name, value: round((c.logged / c.total) * 100, 0), hint: `${c.logged}/${c.total} tiết` })).sort((a, b) => a.value - b.value).slice(0, 8),
  };
}

export type DiaryRow = { period: number; classId: string; className: string; grade: number; subject: string; teacher: string; room: string; logged: boolean; title: string | null; note: string | null; rating: string | null; absent: number };
