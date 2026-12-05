import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { overviewData } from "@/lib/queries/alerts";
import { fmtDateTime } from "@/lib/dates";
import { Alert, BarList, Columns, DataTable, Kpi, LineChart, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

export default async function Overview({ searchParams }: { searchParams: Promise<SP> }) {
  const r = await resolveFilters(await searchParams);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const d = await overviewData(r.f);
  const { att, acad, teach, lib, exam, youth, emu } = d;
  const q = qs(r);
  return (
    <>
      <header className="top">
        <div>
          <h1>Tổng quan</h1>
          <div className="sub">Năm học {r.year.yearName}{r.term ? ` · ${r.term.termName}` : ""}{r.f.gradeId ? ` · ${r.grades.find((g) => g.id === r.f.gradeId)?.gradeName}` : " · toàn trường"}</div>
        </div>
        <FilterBar r={r} show={["year", "term", "grade", "days"]} />
      </header>

      <Kpi n={8}>
        <Stat label="Học sinh" value={d.students} note={`${d.classes} lớp`} />
        <Stat label="Giáo viên" value={teach.total} note={`${teach.teaching} đang được phân công dạy`} />
        <Stat label="Vắng hôm nay" value={att.absentToday} note={`${att.rateToday.toFixed(1)}% · ${att.loggedToday} tiết đã điểm danh`} tone={att.rateToday >= 5 ? "bad" : undefined} />
        <Stat label="Điểm trung bình" value={acad.overall === null ? "—" : acad.overall.toFixed(2)} note={`${acad.atRisk.length} học sinh dưới 5.0`} tone={acad.atRisk.length ? "warn" : undefined} />
        <Stat label="Tiến độ nhập điểm" value={acad.progress.total ? `${Math.round((acad.progress.done / acad.progress.total) * 100)}%` : "—"} note={`${acad.progress.done}/${acad.progress.total} môn-lớp`} />
        <Stat label="Sách quá hạn" value={lib.overdue} note={`${lib.active} phiếu đang mượn`} tone={lib.overdue ? "warn" : undefined} />
        <Stat label="Đoàn viên" value={youth.doanVien} note={`${youth.doanRate.toFixed(0)}% học sinh · ${youth.activities30} hoạt động/30 ngày`} />
        <Stat label="Môn thi sắp tới" value={exam.upcomingCount} note="đã công bố" />
      </Kpi>

      <Section title="Cần chú ý" action={<Link className="btn" href={`/canh-bao?${q}`}>Xem tất cả</Link>}>
        {d.alerts.length === 0 ? <p className="empty">Không có cảnh báo nào.</p> : (
          <div className="alerts">{d.alerts.slice(0, 6).map((a) => <Alert key={a.title} tone={a.tone} title={a.title} detail={a.detail} count={a.count} href={`${a.href}?${q}`} />)}</div>
        )}
      </Section>

      <Section title="Học tập và chuyên cần">
        <Row>
          <S span={4}><Donut title="Phân loại điểm trung bình học sinh" items={acad.studentDistribution} palette="status" centerLabel="học sinh" empty="Chưa có điểm." /></S>
          <S span={4}><Donut title="Tiết vắng có phép và không phép" items={[{ label: "Có phép", value: att.excused }, { label: "Không phép", value: att.unexcused }]} centerLabel="tiết vắng" empty="Không có tiết vắng trong khoảng này." /></S>
          <S span={4}><Columns title="Điểm trung bình theo khối" bars={acad.byGrade} decimals={2} /></S>
        </Row>
        <Row>
          <S span={8}><LineChart title={`Học sinh vắng mỗi ngày (${r.f.days} ngày)`} points={att.trend} /></S>
          <S span={4}><BarList title="Lớp có tỷ lệ vắng cao nhất" bars={att.classRate.slice(0, 6)} unit="%" decimals={1} /></S>
        </Row>
        <Row>
          <S span={6}><BarList title="Lớp có điểm trung bình thấp nhất" bars={acad.lowestClasses.slice(0, 6)} decimals={2} max={10} /></S>
          <S span={6}><BarList title="Môn có điểm trung bình thấp nhất" bars={acad.bySubject.slice(0, 6)} decimals={2} max={10} /></S>
        </Row>
      </Section>

      <Section title="Lịch sắp tới">
        <Row>
          <S span={6}><DataTable title="Môn thi sắp tới" rows={exam.upcoming.slice(0, 6)} empty="Chưa có lịch thi được công bố."
            cols={[{ head: "Môn", cell: (x) => <>{x.subject}<br /><span className="sub">{x.event} · {x.grade}</span></> }, { head: "Giờ thi", cell: (x) => fmtDateTime(x.startsAt) }, { head: "Phòng", cell: (x) => x.rooms, align: "right" }]} /></S>
          <S span={6}><DataTable title="Hoạt động Đoàn sắp tới" rows={youth.upcoming.slice(0, 6)} empty="Chưa có hoạt động nào được lên lịch."
            cols={[{ head: "Hoạt động", cell: (x) => <>{x.title}<br /><span className="sub">{x.location}</span></> }, { head: "Giờ", cell: (x) => fmtDateTime(x.startAt) }, { head: "Đăng ký", cell: (x) => x._count.registrations, align: "right" }]} /></S>
        </Row>
      </Section>

      <Section title="Thi đua, Đoàn và thư viện">
        <Row>
          <S span={4}><DataTable title={`Thi đua lớp${emu.latest ? ` · ${emu.latest}` : ""}`} rows={emu.ranking.slice(0, 7)} empty="Chưa có điểm thi đua lớp."
            cols={[{ head: "Hạng", cell: (x) => x.rank, align: "right" }, { head: "Lớp", cell: (x) => x.className }, { head: "Điểm", cell: (x) => x.score, align: "right" }]} /></S>
          <S span={4}><Donut title="Đoàn viên và thanh niên" items={[{ label: "Đoàn viên", value: youth.doanVien }, { label: "Thanh niên", value: youth.thanhNien }]} centerLabel="thành viên" /></S>
          <S span={4}><Donut title="Tình trạng bản sách" items={[{ label: "Trên kệ", value: lib.available }, { label: "Đang mượn", value: lib.borrowedCopies }, { label: "Mất", value: lib.lost }]} centerLabel="bản sách" /></S>
        </Row>
        <Row>
          <S span={6}><Columns title="Lượt mượn sách 6 tháng" bars={lib.monthly} /></S>
          <S span={6}><Columns title="Hoạt động Đoàn theo tháng" bars={youth.perMonth} /></S>
        </Row>
      </Section>
    </>
  );
}
