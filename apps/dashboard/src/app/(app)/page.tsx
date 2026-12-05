import { resolveFilters, type SP } from "@/lib/filters";
import { overviewData } from "@/lib/queries/alerts";
import { fmtDateTime } from "@/lib/dates";
import { Alert, BarList, Columns, DataTable, LineChart, Section, Stat } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import Link from "next/link";

export default async function Overview({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const d = await overviewData(r.f);
  const { att, acad, teach, lib, exam, youth, emu } = d;
  return (
    <>
      <header className="top">
        <div>
          <h1>Tổng quan</h1>
          <div className="sub">Năm học {r.year.yearName}{r.term ? ` · ${r.term.termName}` : ""}{r.f.gradeId ? ` · ${r.grades.find((g) => g.id === r.f.gradeId)?.gradeName}` : " · toàn trường"}</div>
        </div>
        <FilterBar r={r} show={["year", "term", "grade", "days"]} />
      </header>

      <div className="grid">
        <Stat label="Học sinh" value={d.students} note={`${d.classes} lớp`} />
        <Stat label="Giáo viên" value={teach.total} note={`${teach.teaching} đang được phân công dạy`} />
        <Stat label="Vắng hôm nay" value={att.absentToday} note={`${att.rateToday.toFixed(1)}% · ${att.loggedToday} tiết đã điểm danh`} tone={att.rateToday >= 5 ? "bad" : undefined} />
        <Stat label="Điểm trung bình" value={acad.overall === null ? "—" : acad.overall.toFixed(2)} note={`${acad.atRisk.length} học sinh dưới 5.0`} tone={acad.atRisk.length ? "warn" : undefined} />
        <Stat label="Tiến độ nhập điểm" value={acad.progress.total ? `${Math.round((acad.progress.done / acad.progress.total) * 100)}%` : "—"} note={`${acad.progress.done}/${acad.progress.total} môn-lớp`} />
        <Stat label="Sách quá hạn" value={lib.overdue} note={`${lib.active} phiếu đang mượn`} tone={lib.overdue ? "warn" : undefined} />
        <Stat label="Đoàn viên" value={youth.doanVien} note={`${youth.doanRate.toFixed(0)}% học sinh · ${youth.activities30} hoạt động/30 ngày`} />
        <Stat label="Kỳ thi sắp tới" value={exam.upcomingCount} note="môn thi đã công bố" />
      </div>

      <Section title="Cần chú ý" action={<Link className="btn" href="/canh-bao">Xem tất cả</Link>}>
        {d.alerts.length === 0 ? <p className="empty">Không có cảnh báo nào.</p> : (
          <div className="grid wide">{d.alerts.slice(0, 6).map((a) => <Alert key={a.title} tone={a.tone} title={a.title} detail={a.detail} count={a.count} href={a.href} />)}</div>
        )}
      </Section>

      <Section title="Chuyên cần và học lực">
        <div className="grid wide">
          <LineChart title={`Học sinh vắng mỗi ngày (${r.f.days} ngày)`} points={att.trend} />
          <BarList title="Lớp có tỷ lệ vắng cao nhất" bars={att.classRate.slice(0, 6)} unit="%" decimals={1} />
          <BarList title="Phân bố điểm trung bình học sinh" bars={acad.studentDistribution} />
          <BarList title="Lớp có điểm trung bình thấp nhất" bars={acad.lowestClasses.slice(0, 6)} decimals={2} />
        </div>
      </Section>

      <Section title="Lịch sắp tới">
        <div className="grid wide">
          <DataTable title="Môn thi sắp tới" rows={exam.upcoming.slice(0, 6)} empty="Chưa có lịch thi được công bố."
            cols={[{ head: "Môn", cell: (x) => <>{x.subject}<br /><span className="sub">{x.event} · {x.grade}</span></> }, { head: "Giờ thi", cell: (x) => fmtDateTime(x.startsAt) }, { head: "Phòng", cell: (x) => x.rooms, align: "right" }]} />
          <DataTable title="Hoạt động Đoàn sắp tới" rows={youth.upcoming.slice(0, 6)} empty="Chưa có hoạt động nào được lên lịch."
            cols={[{ head: "Hoạt động", cell: (x) => <>{x.title}<br /><span className="sub">{x.location}</span></> }, { head: "Giờ", cell: (x) => fmtDateTime(x.startAt) }, { head: "Đăng ký", cell: (x) => x._count.registrations, align: "right" }]} />
        </div>
      </Section>

      <Section title="Thi đua, thư viện và Đoàn">
        <div className="grid wide">
          <DataTable title={`Thi đua lớp ${emu.latest ? `· ${emu.latest}` : ""}`} rows={emu.ranking.slice(0, 6)} empty="Chưa có điểm thi đua lớp."
            cols={[{ head: "Hạng", cell: (x) => x.rank, align: "right" }, { head: "Lớp", cell: (x) => x.className }, { head: "Điểm", cell: (x) => x.score, align: "right" }]} />
          <Columns title="Lượt mượn sách 6 tháng" bars={lib.monthly} />
          <BarList title="Hoạt động Đoàn theo tháng" bars={youth.perMonth} />
        </div>
      </Section>
    </>
  );
}
