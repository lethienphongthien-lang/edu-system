import { resolveFilters, type SP } from "@/lib/filters";
import { emulation } from "@/lib/queries/emulation";
import { Badge, BarList, DataTable, Section, Stat } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const e = await emulation(r.f);
  return (
    <>
      <header className="top"><div><h1>Thi đua và nề nếp</h1><div className="sub">Xếp hạng thi đua giữa các lớp và xếp loại nề nếp theo tiết ({r.f.days} ngày gần nhất).</div></div><FilterBar r={r} show={["year", "term", "grade", "days"]} /></header>
      <div className="grid">
        <Stat label="Kỳ chấm thi đua" value={e.periods} note={e.latest ? `Mới nhất: ${e.latest}` : undefined} />
        <Stat label="Tiết đã xếp loại nề nếp" value={e.logged} />
      </div>
      <Section title="Thi đua giữa các lớp">
        <div className="grid wide">
          <DataTable title={`Xếp hạng ${e.latest ?? ""}`} rows={e.ranking} empty="Chưa có điểm thi đua lớp."
            cols={[{ head: "Hạng", cell: (x) => x.rank, align: "right" }, { head: "Lớp", cell: (x) => x.className }, { head: "Điểm", cell: (x) => x.score, align: "right" }]} />
          <BarList title="Tổng điểm thi đua cả học kỳ" bars={e.accumulated} decimals={1} />
        </div>
      </Section>
      <Section title="Nề nếp theo tiết">
        <div className="grid wide">
          <BarList title="Xếp loại các tiết" bars={e.ratingDistribution} empty="Chưa có tiết nào được xếp loại." />
          <DataTable title="Lớp có tỷ lệ tiết xếp loại Yếu cao nhất" rows={e.weak} empty="Chưa có dữ liệu."
            cols={[{ head: "Lớp", cell: (x) => x.className }, { head: "Số tiết", cell: (x) => x.n, align: "right" }, { head: "Yếu", cell: (x) => (x.weakRate >= 20 ? <Badge tone="bad">{x.weakRate.toFixed(0)}%</Badge> : `${x.weakRate.toFixed(0)}%`), align: "right" }, { head: "Tốt", cell: (x) => x.good, align: "right" }]} />
        </div>
      </Section>
    </>
  );
}
