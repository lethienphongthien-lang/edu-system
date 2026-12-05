import { resolveFilters, type SP } from "@/lib/filters";
import { teachers } from "@/lib/queries/teachers";
import Link from "next/link";
import { Badge, DataTable, Kpi, Row, S, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const t = await teachers(r.f);
  return (
    <>
      <header className="top"><div><h1>Giáo viên</h1><div className="sub">Phân công, tiến độ nhập điểm và hoạt động đăng bài{r.term ? ` · ${r.term.termName}` : ""}.</div></div><FilterBar r={r} show={["year", "term", "grade"]} /></header>
      <Kpi n={4}>
        <Stat label="Giáo viên" value={t.total} note={`${t.homeroom} chủ nhiệm`} />
        <Stat label="Đang được phân công dạy" value={t.teaching} note={`${t.idle} chưa có phân công`} />
        <Stat label="Tiến độ điểm dưới 50%" value={t.behind} tone={t.behind ? "warn" : undefined} />
        <Stat label="Không đăng bài 30 ngày" value={t.noPosts} note="trong số giáo viên đang dạy" />
      </Kpi>
      <Row>
        <S span={4}><Donut title="Phân công giảng dạy" items={[{ label: "Đang dạy", value: t.teaching }, { label: "Chưa có phân công", value: t.idle }]} centerLabel="giáo viên" /></S>
        <S span={8}>
        <DataTable title="Danh sách giáo viên" rows={t.rows} csv={`/api/export?type=giao-vien&${qs(r)}`} empty="Chưa có giáo viên."
          cols={[
            { head: "Giáo viên", cell: (x) => <><Link href={`/giao-vien/${x.id}?${qs(r)}`}>{x.name}</Link><br /><span className="sub">{x.code ?? ""}</span></> },
            { head: "Môn", cell: (x) => x.subjects || "—" },
            { head: "Chủ nhiệm", cell: (x) => x.homeroom || "—" },
            { head: "Môn-lớp", cell: (x) => x.assignments, align: "right" },
            { head: "Tiến độ điểm", cell: (x) => (x.assignments === 0 ? "—" : <Badge tone={x.progress < 50 ? "bad" : x.progress < 100 ? "warn" : "good"}>{x.progress.toFixed(0)}%</Badge>), align: "right" },
            { head: "Bài đăng 30 ngày", cell: (x) => x.posts30, align: "right" },
            { head: "Lượt coi thi", cell: (x) => x.invigilations, align: "right" },
          ]} />
        </S>
      </Row>
    </>
  );
}
