import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveFilters, type SP } from "@/lib/filters";
import { studentDetail } from "@/lib/queries/students";
import { fmtDate } from "@/lib/dates";
import { Badge, Card, Columns, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

const LOAN: Record<string, string> = { BORROWED: "Đang mượn", RETURNED: "Đã trả", PARTIALLY_RETURNED: "Trả một phần", OVERDUE: "Quá hạn", LOST: "Mất" };
const RESULT: Record<string, string> = { LEN_LOP: "Lên lớp", O_LAI: "Ở lại lớp", THI_LAI: "Thi lại", CHUA_DU_DIEU_KIEN: "Chưa đủ điều kiện" };
const tone = (v: number | null) => (v === null ? "" : v >= 8 ? "score-hi" : v < 5 ? "score-low" : v < 6.5 ? "score-mid" : "");
const avgOf = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "—");

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const r = await resolveFilters(sp);
  if (!r) return notFound();
  const s = await studentDetail(id, r.f);
  if (!s) return notFound();
  const q = qs(r);
  return (
    <>
      <header className="top">
        <div>
          <div className="crumbs"><Link href={`/hoc-sinh?${q}`}>Học sinh</Link> / {s.name}</div>
          <h1>{s.name}</h1>
          <div className="sub">{s.code ? `Mã ${s.code} · ` : ""}{s.className ? <>Lớp <Link href={`/lop-hoc/${s.classId}?${q}`}>{s.className}</Link></> : "Chưa xếp lớp"} · Năm học {r.year.yearName}</div>
        </div>
        <FilterBar r={r} show={["year", "term"]} />
      </header>
      <Kpi n={4}>
        <Stat label="Điểm trung bình" value={s.overall === null ? "—" : s.overall.toFixed(2)} note={r.term?.termName} tone={s.overall !== null && s.overall < 5 ? "bad" : undefined} />
        <Stat label="Tiết vắng cả năm" value={s.absences.total} note={`${s.absences.excused} có phép · ${s.absences.total - s.absences.excused} không phép`} tone={s.absences.total - s.absences.excused >= 5 ? "warn" : undefined} />
        <Stat label="Điểm rèn luyện Đoàn" value={s.youth ? s.youth.points : "—"} note={s.youth ? `${s.youth.isDoanVien ? "Đoàn viên" : "Thanh niên"} · ${s.youth.dept}` : "Chưa có hồ sơ Đoàn"} />
        <Stat label="Giờ tình nguyện" value={s.youth ? s.youth.hours : "—"} />
      </Kpi>
      <Row>
        <S span={4}><Card title="Thông tin"><dl className="kv">
          <dt>Giới tính</dt><dd>{s.gender ?? "—"}</dd>
          <dt>Ngày sinh</dt><dd>{s.dob ? fmtDate(s.dob) : "—"}</dd>
          <dt>Lớp</dt><dd>{s.className ?? "—"}</dd>
          <dt>GV chủ nhiệm</dt><dd>{s.homeroom ?? "—"}</dd>
          <dt>Phụ huynh</dt><dd>{s.guardian ?? "—"}</dd>
          <dt>Điện thoại PH</dt><dd>{s.guardianPhone ?? "—"}</dd>
        </dl></Card></S>
        <S span={4}><Columns title="Điểm trung bình theo học kỳ" bars={s.termAvg} decimals={2} /></S>
        <S span={4}><Columns title="Tiết vắng theo tháng" bars={s.absences.byMonth} /></S>
      </Row>
      <Section title={`Bảng điểm${r.term ? ` · ${r.term.termName}` : ""}`}>
        <Card>
          {s.scores.length === 0 ? <p className="empty">Chưa có điểm trong học kỳ này.</p> : (
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Môn</th><th>Giáo viên</th><th>Thường xuyên</th><th>Giữa kỳ</th><th>Cuối kỳ</th><th className="r">Trung bình</th></tr></thead>
              <tbody>{s.scores.map((x) => (
                <tr key={x.subject + x.teacher}>
                  <td><b>{x.subject}</b></td><td>{x.teacher || "—"}</td>
                  <td className="num">{x.tx.length ? x.tx.join(" · ") : "—"}</td><td className="num">{x.gk.length ? x.gk.join(" · ") : "—"}</td><td className="num">{x.ck.length ? x.ck.join(" · ") : "—"}</td>
                  <td className={`score ${tone(x.avg)}`} style={{ textAlign: "right" }}>{x.avg === null ? avgOf([...x.tx, ...x.gk, ...x.ck]) : x.avg.toFixed(2)}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </Card>
      </Section>
      <Row>
        <S span={6}><DataTable title="Các tiết vắng gần đây" rows={s.absences.recent} empty="Không có tiết vắng."
          cols={[{ head: "Ngày", cell: (a) => fmtDate(a.date) }, { head: "Tiết", cell: (a) => a.period, align: "right" }, { head: "Môn", cell: (a) => a.subject }, { head: "Loại", cell: (a) => (a.excused ? <Badge tone="good">Có phép</Badge> : <Badge tone="bad">Không phép</Badge>) }]} /></S>
        <S span={6}><DataTable title="Mượn sách" rows={s.loans} empty="Chưa mượn sách."
          cols={[{ head: "Sách", cell: (l) => l.books || "—" }, { head: "Mượn", cell: (l) => fmtDate(l.borrowed) }, { head: "Hạn trả", cell: (l) => fmtDate(l.due) }, { head: "Trạng thái", cell: (l) => <Badge tone={l.status === "OVERDUE" || l.status === "LOST" ? "bad" : l.status === "RETURNED" ? "good" : "neutral"}>{LOAN[l.status] ?? l.status}</Badge> }]} /></S>
      </Row>
      {s.yearEnd.length > 0 && (
        <Section title="Kết quả các năm học">
          <DataTable rows={s.yearEnd} cols={[{ head: "Năm học", cell: (y) => y.academicYear.yearName }, { head: "Điểm TB", cell: (y) => (y.overallAverage === null ? "—" : y.overallAverage.toFixed(2)), align: "right" }, { head: "Hạnh kiểm", cell: (y) => y.conductRank ?? "—" }, { head: "Ngày nghỉ", cell: (y) => y.absenceDays ?? "—", align: "right" }, { head: "Kết quả", cell: (y) => RESULT[y.result] ?? y.result }]} />
        </Section>
      )}
    </>
  );
}
