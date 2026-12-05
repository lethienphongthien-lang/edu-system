import { resolveFilters, type SP } from "@/lib/filters";
import { attendance } from "@/lib/queries/attendance";
import { BarList, Columns, DataTable, LineChart, Section, Stat } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const a = await attendance(r.f);
  return (
    <>
      <header className="top"><div><h1>Chuyên cần</h1><div className="sub">Vắng tính theo học sinh có ít nhất một tiết vắng trong ngày. Khoảng: {r.f.days} ngày gần nhất.</div></div><FilterBar r={r} show={["year", "grade", "days"]} /></header>
      <div className="grid">
        <Stat label="Vắng hôm nay" value={a.absentToday} note={`${a.rateToday.toFixed(1)}% / ${a.students} học sinh`} tone={a.rateToday >= 5 ? "bad" : undefined} />
        <Stat label="Vắng trung bình mỗi ngày" value={a.dailyAvg.toFixed(1)} note={`${a.rateAvg.toFixed(1)}% học sinh`} />
        <Stat label="Tiết vắng có phép" value={a.excused} />
        <Stat label="Tiết vắng không phép" value={a.unexcused} tone={a.unexcused ? "warn" : undefined} />
        <Stat label="Tiết đã điểm danh hôm nay" value={a.loggedToday} />
      </div>
      <Section title="Xu hướng"><div className="grid wide"><LineChart title="Học sinh vắng mỗi ngày" points={a.trend} /><BarList title="Theo khối" bars={a.byGrade} /></div></Section>
      <Section title="Phân tích">
        <div className="grid wide">
          <BarList title="Lớp có tỷ lệ học sinh vắng cao nhất (%)" bars={a.classRate} unit="%" decimals={1} />
          <Columns title="Tiết vắng theo thứ trong tuần" bars={a.byWeekday} />
          <Columns title="Tiết vắng theo tiết học" bars={a.byPeriod} />
        </div>
      </Section>
      <Section title="Học sinh vắng nhiều nhất">
        <DataTable rows={a.topStudents} csv={`/api/export?type=vang&${qs(r)}`} empty="Không có học sinh nào vắng trong khoảng này."
          cols={[{ head: "Học sinh", cell: (s) => <>{s.name}<br /><span className="sub">{s.code}</span></> }, { head: "Lớp", cell: (s) => s.className }, { head: "Số ngày", cell: (s) => s.dayCount, align: "right" }, { head: "Số tiết", cell: (s) => s.periods, align: "right" }, { head: "Không phép", cell: (s) => s.unexcused, align: "right" }]} />
      </Section>
    </>
  );
}
