import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveFilters, type SP } from "@/lib/filters";
import { teacherDetail } from "@/lib/queries/teacher-detail";
import { timetable } from "@/lib/queries/timetable";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { Badge, Card, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";
import { TimetableGrid } from "@/components/timetable-grid";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const r = await resolveFilters(sp);
  if (!r) return notFound();
  const [t, tt] = await Promise.all([teacherDetail(id, r.f), timetable(r.f, { teacherId: id })]);
  if (!t) return notFound();
  const q = qs(r);
  const classes = new Set(t.assignments.map((a) => a.classId));
  const periods = t.assignments.reduce((s, a) => s + a.periods, 0);
  const students = [...new Map(t.assignments.map((a) => [a.classId, a.students])).values()].reduce((a, b) => a + b, 0);
  return (
    <>
      <header className="top">
        <div>
          <div className="crumbs"><Link href={`/giao-vien?${q}`}>Giáo viên</Link> / {t.name}</div>
          <h1>{t.name}</h1>
          <div className="sub">{t.code ? `Mã ${t.code} · ` : ""}{t.subjects.length ? t.subjects.join(", ") : "Chưa có môn phụ trách"}{r.term ? ` · ${r.term.termName}` : ""}</div>
        </div>
        <FilterBar r={r} show={["year", "term"]} />
      </header>
      <Kpi n={4}>
        <Stat label="Lớp đang dạy" value={classes.size} note={`${t.assignments.length} môn-lớp`} />
        <Stat label="Số tiết mỗi tuần" value={periods} />
        <Stat label="Học sinh phụ trách" value={students} />
        <Stat label="Chủ nhiệm" value={t.homeroom.length ? t.homeroom.map((c) => c.name).join(", ") : "—"} />
      </Kpi>
      <Row>
        <S span={4}><Card title="Thông tin"><dl className="kv">
          <dt>Giới tính</dt><dd>{t.gender === "MALE" ? "Nam" : t.gender === "FEMALE" ? "Nữ" : "—"}</dd>
          <dt>Trình độ</dt><dd>{t.degree ?? "—"}</dd>
          <dt>Bắt đầu công tác</dt><dd>{t.startDate ? fmtDate(t.startDate) : "—"}</dd>
          <dt>Môn phụ trách</dt><dd><div className="chips">{t.subjects.map((s) => <span key={s} className="chip">{s}</span>)}</div></dd>
        </dl></Card></S>
        <S span={8}><DataTable title="Lớp đang dạy trong học kỳ" rows={t.assignments} empty="Chưa có phân công trong học kỳ này."
          cols={[{ head: "Lớp", cell: (a) => <Link href={`/lop-hoc/${a.classId}?${q}`}>{a.className}</Link> }, { head: "Môn", cell: (a) => a.subject }, { head: "Sĩ số", cell: (a) => a.students, align: "right" }, { head: "Tiết/tuần", cell: (a) => a.periods, align: "right" }, { head: "Điểm đã nhập", cell: (a) => (a.entries ? a.entries : <Badge tone="warn">Chưa có</Badge>), align: "right" }, { head: "Điểm TB lớp", cell: (a) => (a.avg === null ? "—" : a.avg.toFixed(2)), align: "right" }]} /></S>
      </Row>
      <Section title="Thời khóa biểu giảng dạy"><Card><TimetableGrid g={tt} show={["class", "room"]} /></Card></Section>
      <Row>
        <S span={6}><DataTable title="Bài đăng gần đây (30 ngày)" rows={t.posts} empty="Không có bài đăng nào."
          cols={[{ head: "Bài", cell: (p) => <>{p.title}<br /><span className="sub">{p.subject} · {p.className}</span></> }, { head: "Ngày", cell: (p) => fmtDate(p.at) }]} /></S>
        <S span={6}><DataTable title="Lịch coi thi sắp tới" rows={t.invigilations} empty="Không có lịch coi thi."
          cols={[{ head: "Môn", cell: (i) => <>{i.subject}<br /><span className="sub">{i.event}</span></> }, { head: "Phòng", cell: (i) => i.room }, { head: "Giờ", cell: (i) => fmtDateTime(i.startsAt) }]} /></S>
      </Row>
    </>
  );
}
