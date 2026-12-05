import { resolveFilters, type SP } from "@/lib/filters";
import { emulation } from "@/lib/queries/emulation";
import { Badge, BarList, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const e = await emulation(r.f);
  return (
    <>
      <header className="top"><div><h1>Thi đua và nề nếp</h1><div className="sub">Xếp hạng thi đua giữa các lớp và xếp loại nề nếp theo tiết ({r.f.days} ngày gần nhất).</div></div><FilterBar r={r} show={["year", "term", "grade", "days"]} /></header>
      <Kpi n={3}>
        <Stat label="Kỳ chấm thi đua" value={e.periods} note={e.latest ? `Mới nhất: ${e.latest}` : undefined} />
        <Stat label="Tiết đã xếp loại nề nếp" value={e.logged} />
        <Stat label="Lớp có nhiều tiết Yếu" value={e.weak.filter((w) => w.weakRate >= 20 && w.n >= 5).length} tone="warn" note="từ 20% số tiết trở lên" />
      </Kpi>
      <Section title="Thi đua giữa các lớp">
        <Row>
          <S span={5}><DataTable title={`Xếp hạng ${e.latest ?? ""}`} rows={e.ranking} empty="Chưa có điểm thi đua lớp." cols={[{ head: "Hạng", cell: (x) => x.rank, align: "right" }, { head: "Lớp", cell: (x) => x.className }, { head: "Điểm", cell: (x) => x.score, align: "right" }]} /></S>
          <S span={7}><BarList title="Tổng điểm thi đua cả học kỳ" bars={e.accumulated} decimals={1} /></S>
        </Row>
      </Section>
      <Section title="Nề nếp theo tiết">
        <Row>
          <S span={5}><Donut title="Xếp loại các tiết" items={e.ratingDistribution} palette="status" centerLabel="tiết" empty="Chưa có tiết nào được xếp loại." /></S>
          <S span={7}><DataTable title="Lớp có tỷ lệ tiết xếp loại Yếu cao nhất" rows={e.weak} empty="Chưa có dữ liệu."
            cols={[{ head: "Lớp", cell: (x) => x.className }, { head: "Số tiết", cell: (x) => x.n, align: "right" }, { head: "Yếu", cell: (x) => (x.weakRate >= 20 ? <Badge tone="bad">{x.weakRate.toFixed(0)}%</Badge> : `${x.weakRate.toFixed(0)}%`), align: "right" }, { head: "Tốt", cell: (x) => x.good, align: "right" }]} /></S>
        </Row>
      </Section>
    </>
  );
}
