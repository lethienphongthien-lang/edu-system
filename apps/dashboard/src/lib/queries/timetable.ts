import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";

export type Cell = { subject: string; className: string; teacher: string; room: string; activity?: boolean };
export type Grid = { days: number[]; periods: number[]; cells: Map<string, Cell[]>; version: string | null; slots: number };

const DAY_NAME: Record<number, string> = { 2: "Thứ 2", 3: "Thứ 3", 4: "Thứ 4", 5: "Thứ 5", 6: "Thứ 6", 7: "Thứ 7" };
export const dayName = (d: number) => DAY_NAME[d] ?? `Thứ ${d}`;

/** Thời khóa biểu của phiên bản đang áp dụng trong học kỳ, lọc theo lớp, giáo viên hoặc phòng. */
export async function timetable(f: Filters, scope: { classId?: string; teacherId?: string; roomId?: string } = {}): Promise<Grid> {
  const empty: Grid = { days: [2, 3, 4, 5, 6, 7], periods: [], cells: new Map(), version: null, slots: 0 };
  if (!f.termId) return empty;
  const now = new Date();
  const versions = await prisma.timetableVersion.findMany({ where: { academicTermId: f.termId }, orderBy: { startsOn: "desc" }, select: { id: true, startsOn: true, endsOn: true } });
  const v = versions.find((x) => x.startsOn <= now && (!x.endsOn || x.endsOn >= now)) ?? versions[0];
  if (!v) return empty;
  const [slots, acts] = await Promise.all([
    prisma.timetableSlot.findMany({
      where: { versionId: v.id, ...(scope.classId ? { schoolClassId: scope.classId } : {}), ...(scope.roomId ? { roomId: scope.roomId } : {}), ...(scope.teacherId ? { assignment: { teacherId: scope.teacherId } } : {}), schoolClass: { academicYearId: f.yearId, ...(f.gradeId && !scope.classId ? { gradeLevelId: f.gradeId } : {}) } },
      select: { dayOfWeek: true, periodNo: true, schoolClass: { select: { className: true } }, room: { select: { roomName: true } }, assignment: { select: { subject: { select: { subjectName: true } }, teacher: { select: { fullName: true } } } } },
    }),
    scope.classId ? prisma.timetableActivity.findMany({ where: { versionId: v.id, schoolClassId: scope.classId }, select: { name: true, dayOfWeek: true, periodNo: true, schoolClass: { select: { className: true } } } }) : Promise.resolve([]),
  ]);
  const cells = new Map<string, Cell[]>();
  const put = (day: number, p: number, c: Cell) => { const k = `${day}-${p}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(c); };
  for (const s of slots) put(s.dayOfWeek, s.periodNo, { subject: s.assignment.subject.subjectName, className: s.schoolClass.className, teacher: s.assignment.teacher.fullName, room: s.room.roomName });
  for (const a of acts) put(a.dayOfWeek, a.periodNo, { subject: a.name, className: a.schoolClass.className, teacher: "", room: "", activity: true });
  const maxP = Math.max(0, ...slots.map((s) => s.periodNo), ...acts.map((a) => a.periodNo));
  const maxDay = Math.max(6, ...slots.map((s) => s.dayOfWeek), ...acts.map((a) => a.dayOfWeek));
  return { days: Array.from({ length: maxDay - 1 }, (_, i) => i + 2), periods: Array.from({ length: maxP }, (_, i) => i + 1), cells, version: v.id, slots: slots.length };
}

export async function timetableChoices(f: Filters) {
  const [classes, teachers, rooms] = await Promise.all([
    prisma.schoolClass.findMany({ where: { academicYearId: f.yearId, ...(f.gradeId ? { gradeLevelId: f.gradeId } : {}) }, orderBy: { className: "asc" }, select: { id: true, className: true } }),
    prisma.teacher.findMany({ where: { user: { isActive: true } }, orderBy: { fullName: "asc" }, select: { id: true, fullName: true } }),
    prisma.room.findMany({ orderBy: { roomName: "asc" }, select: { id: true, roomName: true } }),
  ]);
  return { classes, teachers, rooms };
}
