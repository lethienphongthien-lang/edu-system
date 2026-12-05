import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { academics } from "@/lib/queries/academics";
import { Badge, BarList, Columns, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const a = await academics(r.f);
  const q = qs(r);
  const stuCols = [{ head: "Học sinh", cell: (s: (typeof a.lowestStudents)[number]) => <><Link href={`/hoc-sinh/${s.id}?${q}`}>{s.name}</Link><br /><span className="sub">{s.className}</span></> }, { head: "Điểm TB", cell: (s: (typeof a.lowestStudents)[number]) => s.avg.toFixed(2), align: "right" as const }];
  return (
    <>
      <header className="top"><div><h1>Học lực</h1><div className="sub">{r.term ? `${r.term.termName} · ` : ""}Điểm trung bình môn của học kỳ.{a.termLocked ? " Học kỳ đã khóa điểm." : ""}{a.gradesHidden ? " Điểm đang ẩn với học sinh, phụ huynh." : ""}</div></div><FilterBar r={r} show={["year", "term", "grade"]} /></header>
      <Kpi n={4}>
        <Stat label="Điểm trung bình chung" value={a.overall === null ? "—" : a.overall.toFixed(2)} note={`${a.total} điểm trung bình môn`} />
        <Stat label="Học sinh dưới 5.0" value={a.atRisk.length} tone={a.atRisk.length ? "bad" : undefined} note={`trên ${a.studentsWithAvg} học sinh có từ 3 môn`} />
        <Stat label="Tiến độ nhập điểm" value={a.progress.total ? `${Math.round((a.progress.done / a.progress.total) * 100)}%` : "—"} note={`${a.progress.done}/${a.progress.total} môn-lớp`} />
        <Stat label="Chờ duyệt mở khóa điểm" value={a.unlockPending} tone={a.unlockPending ? "warn" : undefined} />
      </Kpi>
      <Section title="Phân bố">
        <Row>
          <S span={4}><Donut title="Phân loại điểm trung bình học sinh" items={a.studentDistribution} palette="status" centerLabel="học sinh có điểm" note={`${a.studentsWithAvg} trên ${a.enrolledTotal} học sinh đã có điểm (từ 3 môn trở lên).`} /></S>
          <S span={4}><Columns title="Điểm trung bình môn (số lượt)" bars={a.distribution} /></S>
          <S span={4}><Columns title="So sánh các học kỳ (điểm TB)" bars={a.termCompare} decimals={2} /></S>
        </Row>
        <Row><S span={4}><Donut title="Kết quả cuối năm" items={a.yearEnd} empty="Chưa có kết quả cuối năm." centerLabel="học sinh" /></S></Row>
      </Section>
      <Section title="Theo môn, khối và lớp">
        <Row>
          <S span={6}><BarList title="Điểm trung bình theo môn" bars={a.bySubject} decimals={2} max={10} /></S>
          <S span={6}><BarList title="Điểm trung bình theo khối" bars={a.byGrade} decimals={2} max={10} /></S>
          <S span={6}><BarList title="Lớp thấp nhất" bars={a.lowestClasses} decimals={2} max={10} /></S>
          <S span={6}><BarList title="Lớp cao nhất" bars={a.highestClasses} decimals={2} max={10} /></S>
        </Row>
        <div style={{ marginTop: 14 }}><DataTable title="Chi tiết theo môn" rows={a.subjectDetail} empty="Chưa có điểm."
          cols={[{ head: "Môn", cell: (s) => s.label }, { head: "Điểm TB", cell: (s) => s.avg.toFixed(2), align: "right" }, { head: "Số điểm", cell: (s) => s.n, align: "right" }, { head: "Tỷ lệ dưới 5", cell: (s) => (s.below5 >= 20 ? <Badge tone="warn">{s.below5.toFixed(0)}%</Badge> : `${s.below5.toFixed(0)}%`), align: "right" }]} /></div>
      </Section>
      <Section title="Học sinh">
        <Row>
          <S span={6}><DataTable title="Điểm trung bình thấp nhất" rows={a.lowestStudents} csv={`/api/export?type=diem-thap&${q}`} empty="Chưa có dữ liệu." cols={stuCols} /></S>
          <S span={6}><DataTable title="Điểm trung bình cao nhất" rows={a.highestStudents} empty="Chưa có dữ liệu." cols={stuCols} /></S>
        </Row>
      </Section>
      {a.missing.length > 0 && (
        <Section title="Môn-lớp chưa có điểm">
          <DataTable rows={a.missing.slice(0, 40)} cols={[{ head: "Giáo viên", cell: (m) => m.teacher }, { head: "Môn", cell: (m) => m.subject }, { head: "Lớp", cell: (m) => m.className }]} limitNote={a.missing.length > 40 ? `Hiển thị 40/${a.missing.length}.` : undefined} />
        </Section>
      )}
    </>
  );
}
