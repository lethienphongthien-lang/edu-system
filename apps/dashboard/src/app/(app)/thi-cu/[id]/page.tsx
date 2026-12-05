import Link from "next/link";
import { notFound } from "next/navigation";
import { examDetail } from "@/lib/queries/exams";
import { resolveFilters, type SP } from "@/lib/filters";
import { qs } from "@/components/filter-bar";
import { fmtDateTime } from "@/lib/dates";
import { Badge, Card, Kpi, Section, Stat } from "@/components/ui";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [e, r] = await Promise.all([examDetail(id), resolveFilters(sp)]);
  if (!e || !r) return notFound();
  const rooms = e.papers.reduce((s, p) => s + p.rooms.length, 0);
  const seats = e.papers.reduce((s, p) => s + p.rooms.reduce((a, x) => a + x.seats, 0), 0);
  const short = e.papers.reduce((s, p) => s + p.rooms.filter((x) => x.invigilators.length < 2).length, 0);
  return (
    <>
      <header className="top"><div>
        <div className="crumbs"><Link href={`/thi-cu?${qs(r)}`}>Lịch thi</Link> / {e.title}</div>
        <h1>{e.title}</h1><div className="sub">{e.category} · {e.grade} · {e.term} · <Badge>{e.status}</Badge></div>
      </div></header>
      <Kpi n={4}><Stat label="Môn thi" value={e.papers.length} /><Stat label="Phòng thi" value={rooms} /><Stat label="Chỗ ngồi" value={seats} /><Stat label="Phòng thiếu giám thị" value={short} tone={short ? "bad" : "good"} /></Kpi>
      {e.notes ? <div style={{ marginTop: 14 }}><Card title="Ghi chú"><p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{e.notes}</p></Card></div> : null}
      {e.papers.map((p) => (
        <Section key={p.id} title={`${p.subject} · ${fmtDateTime(p.startsAt)} → ${fmtDateTime(p.endsAt)}`}>
          <Card>
            {p.rooms.length === 0 ? <p className="empty">Chưa xếp phòng.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>Phòng thi</th><th>Địa điểm</th><th className="r">Số thí sinh</th><th>Giám thị</th></tr></thead>
                <tbody>{p.rooms.map((x) => (
                  <tr key={x.label}><td><b>{x.label}</b></td><td>{x.place ?? "—"}</td><td className="r">{x.seats}</td>
                    <td>{x.invigilators.length ? x.invigilators.join(", ") : <Badge tone="bad">Chưa có</Badge>}{x.invigilators.length === 1 ? <> <Badge tone="warn">Thiếu 1</Badge></> : null}</td></tr>))}</tbody>
              </table></div>
            )}
            <p className="sub" style={{ marginTop: 8 }}>Thí sinh có mặt trước giờ thi {p.reportMinutes} phút.</p>
          </Card>
        </Section>
      ))}
    </>
  );
}
