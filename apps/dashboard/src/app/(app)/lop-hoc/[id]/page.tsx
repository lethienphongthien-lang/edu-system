import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveFilters, type SP } from "@/lib/filters";
import { classDetail } from "@/lib/queries/classes";
import { timetable } from "@/lib/queries/timetable";
import { BarList, Card, DataTable, Kpi, LineChart, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";
import { TablePager } from "@/components/table-pager";
import { TimetableGrid } from "@/components/timetable-grid";

const tone = (v: number | null) => (v === null ? "" : v >= 8 ? "score-hi" : v < 5 ? "score-low" : v < 6.5 ? "score-mid" : "");

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const r = await resolveFilters(sp);
  if (!r) return notFound();
  const [c, tt] = await Promise.all([classDetail(id, r.f), timetable(r.f, { classId: id })]);
  if (!c) return notFound();
  const q = qs(r);
  return (
    <>
      <header className="top">
        <div>
          <div className="crumbs"><Link href={`/lop-hoc?${q}`}>Lớp học</Link> / {c.name}</div>
          <h1>Lớp {c.name}</h1>
          <div className="sub">{c.grade} · {c.shift} · Năm học {c.year}{r.term ? ` · ${r.term.termName}` : ""}</div>
        </div>
        <FilterBar r={r} show={["year", "term", "days"]} />
      </header>
      <Kpi n={4}>
        <Stat label="Sĩ số" value={c.students} note={`${c.male} nam · ${c.female} nữ`} />
        <Stat label="Điểm trung bình lớp" value={c.classAvg === null ? "—" : c.classAvg.toFixed(2)} />
        <Stat label="GV chủ nhiệm" value={c.homeroom?.fullName ?? "—"} note={c.monitor ? `Lớp trưởng: ${c.monitor}` : undefined} />
        <Stat label="Phòng học" value={c.room?.roomName ?? "—"} note={c.room ? `Sức chứa ${c.room.capacity}` : undefined} />
      </Kpi>
      <Row>
        <S span={4}><Donut title="Cơ cấu giới tính" items={[{ label: "Nam", value: c.male }, { label: "Nữ", value: c.female }]} centerLabel="học sinh" /></S>
        <S span={8}><LineChart title={`Học sinh vắng mỗi ngày (${r.f.days} ngày)`} points={c.trend} /></S>
      </Row>
      <Section title="Giáo viên bộ môn">
        <DataTable rows={c.teaching} empty="Chưa có phân công giảng dạy trong học kỳ này."
          cols={[{ head: "Môn", cell: (t) => <b>{t.subject}</b> }, { head: "Giáo viên", cell: (t) => <Link href={`/giao-vien/${t.teacherId}?${q}`}>{t.teacher}</Link> }, { head: "Số tiết/tuần", cell: (t) => t.periods, align: "right" }, { head: "Điểm TB môn", cell: (t) => (t.avg === null ? "—" : t.avg.toFixed(2)), align: "right" }]} />
      </Section>
      <Section title="Bảng điểm trung bình môn">
        <Card>
          {c.matrix.length === 0 || c.subjects.length === 0 ? <p className="empty">Chưa có điểm trong học kỳ này.</p> : (
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>#</th><th>Học sinh</th>{c.subjects.map((s) => <th key={s.aid} className="r">{s.name}</th>)}<th className="r">TB chung</th></tr></thead>
              <tbody>{c.matrix.map((m, i) => (
                <tr key={m.id} hidden={i >= 15}>
                  <td className="num">{i + 1}</td>
                  <td><Link href={`/hoc-sinh/${m.id}?${q}`}>{m.name}</Link><br /><span className="sub">{m.code}</span></td>
                  {m.cells.map((v, j) => <td key={j} className={`score ${tone(v)}`}>{v === null ? "—" : v.toFixed(1)}</td>)}
                  <td className={`score ${tone(m.avg)}`}>{m.avg === null ? "—" : m.avg.toFixed(2)}</td>
                </tr>))}</tbody>
            </table></div>
          )}
          <TablePager size={15} total={c.matrix.length} />
        </Card>
      </Section>
      <Row>
        <S span={6}><BarList title="Điểm trung bình theo môn" bars={c.subjectAvg} decimals={2} max={10} /></S>
        <S span={6}><DataTable title="Học sinh vắng nhiều nhất" rows={c.absentStudents} empty="Không có học sinh nào vắng trong khoảng này."
          cols={[{ head: "Học sinh", cell: (s) => <Link href={`/hoc-sinh/${s.id}?${q}`}>{s.name}</Link> }, { head: "Số ngày vắng", cell: (s) => s.days, align: "right" }]} /></S>
      </Row>
      <Section title="Thời khóa biểu"><Card><TimetableGrid g={tt} show={["teacher", "room"]} /></Card></Section>
    </>
  );
}
