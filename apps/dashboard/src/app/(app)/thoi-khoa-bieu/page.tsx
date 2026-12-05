import { resolveFilters, type SP } from "@/lib/filters";
import { timetable, timetableChoices } from "@/lib/queries/timetable";
import { Card, Kpi, Stat } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { TimetableGrid } from "@/components/timetable-grid";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const r = await resolveFilters(sp);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const ch = await timetableChoices(r.f);
  const classId = one(sp.cls), teacherId = one(sp.gv), roomId = one(sp.room);
  const scope = classId ? { classId } : teacherId ? { teacherId } : roomId ? { roomId } : {};
  const g = await timetable(r.f, scope);
  const title = classId ? `Lớp ${ch.classes.find((c) => c.id === classId)?.className ?? ""}` : teacherId ? ch.teachers.find((t) => t.id === teacherId)?.fullName ?? "Giáo viên" : roomId ? `Phòng ${ch.rooms.find((x) => x.id === roomId)?.roomName ?? ""}` : "Toàn trường";
  const show: ("class" | "teacher" | "room")[] = classId ? ["teacher", "room"] : teacherId ? ["class", "room"] : roomId ? ["class", "teacher"] : ["class", "teacher", "room"];
  return (
    <>
      <header className="top"><div><h1>Thời khóa biểu</h1><div className="sub">{title}{r.term ? ` · ${r.term.termName}` : ""}. Chọn một lớp, giáo viên hoặc phòng (chỉ chọn một).</div></div>
        <FilterBar r={r} show={["year", "term", "grade"]}>
          <label>Lớp<select name="cls" defaultValue={classId}><option value="">—</option>{ch.classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}</select></label>
          <label>Giáo viên<select name="gv" defaultValue={teacherId}><option value="">—</option>{ch.teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></label>
          <label>Phòng<select name="room" defaultValue={roomId}><option value="">—</option>{ch.rooms.map((x) => <option key={x.id} value={x.id}>{x.roomName}</option>)}</select></label>
        </FilterBar>
      </header>
      <Kpi n={3}>
        <Stat label="Tiết trong tuần" value={g.slots} />
        <Stat label="Số lớp" value={ch.classes.length} />
        <Stat label="Số phòng" value={ch.rooms.length} />
      </Kpi>
      <div style={{ marginTop: 14 }}><Card title={title}>{!classId && !teacherId && !roomId && g.slots > 40 ? <p className="sub" style={{ marginBottom: 10 }}>Toàn trường có nhiều tiết trùng giờ ở các lớp khác nhau. Chọn một lớp, giáo viên hoặc phòng để xem gọn.</p> : null}<TimetableGrid g={g} show={show} /></Card></div>
    </>
  );
}
