import { resolveFilters, type SP } from "@/lib/filters";
import { academics } from "@/lib/queries/academics";
import { Badge, BarList, Columns, DataTable, Section, Stat } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const a = await academics(r.f);
  return (
    <>
      <header className="top"><div><h1>Học lực</h1><div className="sub">{r.term ? `${r.term.termName} · ` : ""}Điểm trung bình môn của học kỳ.{a.termLocked ? " Học kỳ đã khóa điểm." : ""}{a.gradesHidden ? " Điểm đang ẩn với học sinh, phụ huynh." : ""}</div></div><FilterBar r={r} show={["year", "term", "grade"]} /></header>
      <div className="grid">
        <Stat label="Điểm trung bình chung" value={a.overall === null ? "—" : a.overall.toFixed(2)} note={`${a.total} điểm trung bình môn`} />
        <Stat label="Học sinh dưới 5.0" value={a.atRisk.length} tone={a.atRisk.length ? "bad" : undefined} note={`trên ${a.studentsWithAvg} học sinh có từ 3 môn`} />
        <Stat label="Tiến độ nhập điểm" value={a.progress.total ? `${Math.round((a.progress.done / a.progress.total) * 100)}%` : "—"} note={`${a.progress.done}/${a.progress.total} môn-lớp`} />
        <Stat label="Chờ duyệt mở khóa điểm" value={a.unlockPending} tone={a.unlockPending ? "warn" : undefined} />
      </div>
      <Section title="Phân bố">
        <div className="grid wide">
          <BarList title="Điểm trung bình học sinh (số học sinh)" bars={a.studentDistribution} />
          <BarList title="Điểm trung bình môn (số lượt)" bars={a.distribution} />
          <Columns title="So sánh các học kỳ (điểm TB)" bars={a.termCompare} decimals={2} />
          <BarList title="Kết quả cuối năm" bars={a.yearEnd} empty="Chưa có kết quả cuối năm." />
        </div>
      </Section>
      <Section title="Theo môn, khối và lớp">
        <div className="grid wide">
          <BarList title="Điểm trung bình theo môn" bars={a.bySubject} decimals={2} max={10} />
          <BarList title="Điểm trung bình theo khối" bars={a.byGrade} decimals={2} max={10} />
          <BarList title="Lớp thấp nhất" bars={a.lowestClasses} decimals={2} max={10} />
          <BarList title="Lớp cao nhất" bars={a.highestClasses} decimals={2} max={10} />
        </div>
        <DataTable title="Chi tiết theo môn" rows={a.subjectDetail} empty="Chưa có điểm."
          cols={[{ head: "Môn", cell: (s) => s.label }, { head: "Điểm TB", cell: (s) => s.avg.toFixed(2), align: "right" }, { head: "Số điểm", cell: (s) => s.n, align: "right" }, { head: "Tỷ lệ dưới 5", cell: (s) => (s.below5 >= 20 ? <Badge tone="warn">{s.below5.toFixed(0)}%</Badge> : `${s.below5.toFixed(0)}%`), align: "right" }]} />
      </Section>
      <Section title="Học sinh">
        <div className="grid wide">
          <DataTable title="Điểm trung bình thấp nhất" rows={a.lowestStudents} csv={`/api/export?type=diem-thap&${qs(r)}`} empty="Chưa có dữ liệu."
            cols={[{ head: "Học sinh", cell: (s) => <>{s.name}<br /><span className="sub">{s.className}</span></> }, { head: "Điểm TB", cell: (s) => s.avg.toFixed(2), align: "right" }]} />
          <DataTable title="Điểm trung bình cao nhất" rows={a.highestStudents} empty="Chưa có dữ liệu."
            cols={[{ head: "Học sinh", cell: (s) => <>{s.name}<br /><span className="sub">{s.className}</span></> }, { head: "Điểm TB", cell: (s) => s.avg.toFixed(2), align: "right" }]} />
        </div>
      </Section>
      {a.missing.length > 0 && (
        <Section title="Môn-lớp chưa có điểm">
          <DataTable rows={a.missing.slice(0, 40)} cols={[{ head: "Giáo viên", cell: (m) => m.teacher }, { head: "Môn", cell: (m) => m.subject }, { head: "Lớp", cell: (m) => m.className }]} limitNote={a.missing.length > 40 ? `Hiển thị 40/${a.missing.length}.` : undefined} />
        </Section>
      )}
    </>
  );
}
