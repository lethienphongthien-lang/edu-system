import { resolveFilters, type SP } from "@/lib/filters";
import { exams } from "@/lib/queries/exams";
import { fmtDateTime } from "@/lib/dates";
import { Badge, BarList, DataTable, Section, Stat } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const e = await exams(r.f);
  return (
    <>
      <header className="top"><div><h1>Thi cử</h1><div className="sub">Kỳ thi, lịch thi và giám thị trong năm học.</div></div><FilterBar r={r} show={["year", "grade"]} /></header>
      <div className="grid">
        <Stat label="Kỳ thi" value={e.events} />
        <Stat label="Môn thi sắp tới" value={e.upcomingCount} />
        <Stat label="Phòng thiếu giám thị" value={e.lacking.length} tone={e.lacking.length ? "bad" : undefined} />
        <Stat label="Vi phạm khi làm bài (30 ngày)" value={e.violations30} tone={e.violations30 ? "warn" : undefined} />
      </div>
      <Section title="Lịch thi sắp tới">
        <DataTable rows={e.upcoming} empty="Chưa có lịch thi nào được công bố."
          cols={[{ head: "Môn", cell: (x) => <>{x.subject}<br /><span className="sub">{x.event} · {x.grade}</span></> }, { head: "Bắt đầu", cell: (x) => fmtDateTime(x.startsAt) }, { head: "Kết thúc", cell: (x) => fmtDateTime(x.endsAt) }, { head: "Phòng", cell: (x) => x.rooms, align: "right" }, { head: "Chỗ ngồi", cell: (x) => x.seats, align: "right" }, { head: "Thiếu giám thị", cell: (x) => (x.short ? <Badge tone="bad">{x.short} phòng</Badge> : "Đủ"), align: "right" }]} />
      </Section>
      <Section title="Tổng hợp">
        <div className="grid wide">
          <BarList title="Kỳ thi theo trạng thái" bars={e.byStatus} />
          <BarList title="Vi phạm khi làm bài theo loại (30 ngày)" bars={e.violationTypes} />
          <DataTable title="Các kỳ thi gần đây" rows={e.list} empty="Chưa có kỳ thi." cols={[{ head: "Kỳ thi", cell: (x) => <>{x.title}<br /><span className="sub">{x.category} · {x.term}</span></> }, { head: "Khối", cell: (x) => x.grade }, { head: "Trạng thái", cell: (x) => x.status }, { head: "Môn", cell: (x) => x.papers, align: "right" }]} />
        </div>
      </Section>
    </>
  );
}
