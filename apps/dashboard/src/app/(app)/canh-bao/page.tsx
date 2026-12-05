import { resolveFilters, type SP } from "@/lib/filters";
import { overviewData } from "@/lib/queries/alerts";
import { fmtDateTime } from "@/lib/dates";
import Link from "next/link";
import { Alert, Badge, DataTable, Section } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Alerts({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const d = await overviewData(r.f);
  return (
    <>
      <header className="top"><div><h1>Cảnh báo</h1><div className="sub">Những việc cần lãnh đạo theo dõi, sắp theo mức độ.</div></div><FilterBar r={r} show={["year", "term", "grade", "days"]} /></header>
      {d.alerts.length === 0 ? <p className="empty">Hiện không có cảnh báo nào.</p> : <div className="alerts">{d.alerts.map((a) => <Alert key={a.title} tone={a.tone} title={a.title} detail={a.detail} count={a.count} href={`${a.href}?${qs(r)}`} />)}</div>}

      <Section title="Học sinh vắng nhiều ngày">
        <DataTable rows={d.frequentAbsent.slice(0, 30)} csv={`/api/export?type=vang&${qs(r)}`} empty="Không có học sinh nào vắng nhiều."
          cols={[{ head: "Học sinh", cell: (s) => <><Link href={`/hoc-sinh/${s.id}?${qs(r)}`}>{s.name}</Link><br /><span className="sub">{s.code}</span></> }, { head: "Lớp", cell: (s) => s.className }, { head: "Số ngày vắng", cell: (s) => s.dayCount, align: "right" }, { head: "Số tiết", cell: (s) => s.periods, align: "right" }, { head: "Không phép", cell: (s) => (s.unexcused ? <Badge tone="bad">{s.unexcused}</Badge> : 0), align: "right" }]} />
      </Section>
      <Section title="Học sinh có điểm trung bình dưới 5.0">
        <DataTable rows={d.acad.atRisk.slice(0, 30)} csv={`/api/export?type=diem-thap&${qs(r)}`} empty="Không có học sinh nào dưới 5.0."
          cols={[{ head: "Học sinh", cell: (s) => <><Link href={`/hoc-sinh/${s.id}?${qs(r)}`}>{s.name}</Link><br /><span className="sub">{s.code}</span></> }, { head: "Lớp", cell: (s) => s.className }, { head: "Điểm TB", cell: (s) => s.avg.toFixed(2), align: "right" }, { head: "Số môn", cell: (s) => s.n, align: "right" }]} />
      </Section>
      <Section title="Môn-lớp chưa có điểm">
        <DataTable rows={d.acad.missing.slice(0, 30)} empty="Mọi môn-lớp đều đã có điểm."
          cols={[{ head: "Giáo viên", cell: (m) => m.teacher }, { head: "Môn", cell: (m) => m.subject }, { head: "Lớp", cell: (m) => m.className }]} limitNote={d.acad.missing.length > 30 ? `Hiển thị 30/${d.acad.missing.length}.` : undefined} />
      </Section>
      <Section title="Phòng thi thiếu giám thị">
        <DataTable rows={d.exam.lacking.slice(0, 30)} empty="Các phòng thi đều đủ giám thị."
          cols={[{ head: "Kỳ thi", cell: (x) => x.event }, { head: "Môn", cell: (x) => x.subject }, { head: "Phòng", cell: (x) => x.room }, { head: "Giờ", cell: (x) => fmtDateTime(x.startsAt) }, { head: "Hiện có", cell: (x) => x.have, align: "right" }]} />
      </Section>
      <Section title="Sách quá hạn">
        <DataTable rows={d.lib.overdueRows.slice(0, 30)} csv={`/api/export?type=qua-han&${qs(r)}`} empty="Không có sách quá hạn."
          cols={[{ head: "Học sinh", cell: (o) => <>{o.student}<br /><span className="sub">{o.className}</span></> }, { head: "Sách", cell: (o) => o.books }, { head: "Hạn trả", cell: (o) => o.due }, { head: "Trễ", cell: (o) => <Badge tone={o.lateDays > 7 ? "bad" : "warn"}>{o.lateDays} ngày</Badge>, align: "right" }]} />
      </Section>
    </>
  );
}
