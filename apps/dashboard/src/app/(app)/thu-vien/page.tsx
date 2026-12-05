import { resolveFilters, type SP } from "@/lib/filters";
import { library } from "@/lib/queries/library";
import { Badge, BarList, Columns, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const l = await library(r.f);
  type Row_ = (typeof l.overdueRows)[number];
  const cols = [{ head: "Học sinh", cell: (o: Row_) => <>{o.student}<br /><span className="sub">{o.className}</span></> }, { head: "Sách", cell: (o: Row_) => o.books }, { head: "Mượn", cell: (o: Row_) => o.borrowed }, { head: "Hạn trả", cell: (o: Row_) => o.due }];
  return (
    <>
      <header className="top"><div><h1>Thư viện</h1><div className="sub">Kho sách và tình hình mượn trả.</div></div><FilterBar r={r} show={["year"]} /></header>
      <Kpi n={4}>
        <Stat label="Đầu sách" value={l.titles} note={`${l.totalCopies} bản`} />
        <Stat label="Bản sách còn trên kệ" value={l.available} note={`${l.availableRate.toFixed(0)}% · ${l.borrowedCopies} đang mượn · ${l.lost} mất`} />
        <Stat label="Phiếu đang mượn" value={l.active} />
        <Stat label="Quá hạn" value={l.overdue} note={`${l.overdueOver7} quá hạn trên 7 ngày`} tone={l.overdue ? "warn" : undefined} />
      </Kpi>
      <Section title="Mượn trả">
        <Row>
          <S span={4}><Donut title="Tình trạng bản sách" items={[{ label: "Trên kệ", value: l.available }, { label: "Đang mượn", value: l.borrowedCopies }, { label: "Mất", value: l.lost }]} centerLabel="bản sách" /></S>
          <S span={4}><Columns title="Lượt mượn theo tháng (6 tháng)" bars={l.monthly} /></S>
          <S span={4}><BarList title="Sách được mượn nhiều nhất (90 ngày)" bars={l.topTitles} /></S>
        </Row>
      </Section>
      <Section title="Sách quá hạn"><DataTable rows={l.overdueRows} csv={`/api/export?type=qua-han&${qs(r)}`} empty="Không có sách quá hạn." cols={[...cols, { head: "Trễ", cell: (o) => <Badge tone={o.lateDays > 7 ? "bad" : "warn"}>{o.lateDays} ngày</Badge>, align: "right" as const }]} /></Section>
      <Section title="Sắp đến hạn (3 ngày tới)"><DataTable rows={l.dueSoon} empty="Không có phiếu nào sắp đến hạn." cols={cols} /></Section>
    </>
  );
}
