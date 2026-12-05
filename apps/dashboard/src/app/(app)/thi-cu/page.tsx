import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { exams } from "@/lib/queries/exams";
import { fmtDateTime } from "@/lib/dates";
import { Badge, BarList, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const e = await exams(r.f);
  const q = qs(r);
  return (
    <>
      <header className="top"><div><h1>Lịch thi</h1><div className="sub">Kỳ thi, lịch thi, phòng thi và giám thị trong năm học. Bấm một kỳ thi để xem chi tiết.</div></div><FilterBar r={r} show={["year", "grade"]} /></header>
      <Kpi n={4}>
        <Stat label="Kỳ thi" value={e.events} />
        <Stat label="Môn thi sắp tới" value={e.upcomingCount} />
        <Stat label="Phòng thiếu giám thị" value={e.lacking.length} tone={e.lacking.length ? "bad" : undefined} />
        <Stat label="Vi phạm khi làm bài (30 ngày)" value={e.violations30} tone={e.violations30 ? "warn" : undefined} />
      </Kpi>
      <Section title="Lịch thi sắp tới">
        <DataTable rows={e.upcoming} empty="Chưa có lịch thi nào được công bố."
          cols={[{ head: "Môn", cell: (x) => <>{x.subject}<br /><span className="sub">{x.event} · {x.grade}</span></> }, { head: "Bắt đầu", cell: (x) => fmtDateTime(x.startsAt) }, { head: "Kết thúc", cell: (x) => fmtDateTime(x.endsAt) }, { head: "Phòng", cell: (x) => x.rooms, align: "right" }, { head: "Chỗ ngồi", cell: (x) => x.seats, align: "right" }, { head: "Giám thị", cell: (x) => (x.short ? <Badge tone="bad">Thiếu {x.short} phòng</Badge> : <Badge tone="good">Đủ</Badge>), align: "right" }]} />
      </Section>
      <Section title="Các kỳ thi">
        <Row>
          <S span={8}><DataTable title="Danh sách kỳ thi" rows={e.list} empty="Chưa có kỳ thi."
            cols={[{ head: "Kỳ thi", cell: (x) => <><Link href={`/thi-cu/${x.id}?${q}`}>{x.title}</Link><br /><span className="sub">{x.category} · {x.term}</span></> }, { head: "Khối", cell: (x) => x.grade }, { head: "Trạng thái", cell: (x) => x.status }, { head: "Môn", cell: (x) => x.papers, align: "right" }]} /></S>
          <S span={4}><Donut title="Kỳ thi theo trạng thái" items={e.byStatus} centerLabel="kỳ thi" /></S>
          <S span={6}><BarList title="Vi phạm khi làm bài theo loại (30 ngày)" bars={e.violationTypes} /></S>
        </Row>
      </Section>
    </>
  );
}
