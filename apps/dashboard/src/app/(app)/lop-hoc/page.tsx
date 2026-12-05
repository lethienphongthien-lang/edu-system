import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { classList } from "@/lib/queries/classes";
import { Badge, BarList, DataTable, Kpi, Row, S, Stat } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const cs = await classList(r.f);
  const total = cs.reduce((s, c) => s + c.students, 0);
  const withAvg = cs.filter((c) => c.avg !== null);
  const q = qs(r);
  return (
    <>
      <header className="top"><div><h1>Lớp học</h1><div className="sub">Danh sách lớp năm học {r.year.yearName}. Chọn một lớp để xem học sinh, bảng điểm, giáo viên bộ môn và thời khóa biểu.</div></div><FilterBar r={r} show={["year", "term", "grade"]} /></header>
      <Kpi n={4}>
        <Stat label="Số lớp" value={cs.length} />
        <Stat label="Học sinh" value={total} note={cs.length ? `Trung bình ${(total / cs.length).toFixed(1)} học sinh/lớp` : undefined} />
        <Stat label="Lớp chưa có GV chủ nhiệm" value={cs.filter((c) => !c.homeroom).length} tone={cs.some((c) => !c.homeroom) ? "warn" : undefined} />
        <Stat label="Lớp điểm TB cao nhất" value={withAvg.length ? [...withAvg].sort((a, b) => b.avg! - a.avg!)[0].name : "—"} note={withAvg.length ? `${[...withAvg].sort((a, b) => b.avg! - a.avg!)[0].avg!.toFixed(2)} điểm` : undefined} />
      </Kpi>
      <Row>
        <S span={8}><DataTable title="Danh sách lớp" rows={cs} empty="Chưa có lớp nào."
          cols={[
            { head: "Lớp", cell: (c) => <Link href={`/lop-hoc/${c.id}?${q}`}>{c.name}</Link> },
            { head: "Khối", cell: (c) => c.grade },
            { head: "GV chủ nhiệm", cell: (c) => (c.homeroomId ? <Link href={`/giao-vien/${c.homeroomId}?${q}`}>{c.homeroom}</Link> : "—") },
            { head: "Lớp trưởng", cell: (c) => c.monitor ?? "—" },
            { head: "Phòng", cell: (c) => c.room ?? "—" },
            { head: "Buổi", cell: (c) => c.shift },
            { head: "Sĩ số", cell: (c) => c.students, align: "right" },
            { head: "Điểm TB", cell: (c) => (c.avg === null ? "—" : <Badge tone={c.avg < 5 ? "bad" : c.avg >= 8 ? "good" : "neutral"}>{c.avg.toFixed(2)}</Badge>), align: "right" },
          ]} /></S>
        <S span={4}><BarList title="Sĩ số theo lớp" bars={cs.map((c) => ({ label: c.name, value: c.students }))} /></S>
      </Row>
    </>
  );
}
