import { doan } from "@/lib/queries/doan";
import { fmtDateTime } from "@/lib/dates";
import { BarList, Columns, DataTable, Kpi, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";

export default async function Page() {
  const y = await doan();
  return (
    <>
      <header className="top"><div><h1>Đoàn thanh niên</h1><div className="sub">Số liệu từ Cổng thông tin Đoàn. Không phụ thuộc bộ lọc năm học.</div></div></header>
      <Kpi n={6}>
        <Stat label="Đoàn viên" value={y.doanVien} note={`${y.doanRate.toFixed(0)}% trong ${y.total} thành viên`} />
        <Stat label="Thanh niên chưa vào Đoàn" value={y.thanhNien} />
        <Stat label="Hoạt động 30 ngày" value={y.activities30} note={`Điểm danh ${y.attendance30}/${y.registrations30} đăng ký (${y.attendanceRate30.toFixed(0)}%)`} />
        <Stat label="Giờ tình nguyện" value={y.volunteerHours} note={`${y.volunteers} thành viên tham gia`} />
        <Stat label="Vi phạm nề nếp 30 ngày" value={y.violations30} tone={y.violations30 ? "warn" : undefined} />
        <Stat label="Chờ xử lý" value={y.volPending + y.feedbackNew} note={`${y.volPending} tình nguyện · ${y.feedbackNew} góp ý mới`} />
      </Kpi>
      <Section title="Hoạt động">
        <Row>
          <S span={4}><Donut title="Đoàn viên và thanh niên" items={[{ label: "Đoàn viên", value: y.doanVien }, { label: "Thanh niên", value: y.thanhNien }]} centerLabel="thành viên" /></S>
          <S span={4}><Columns title="Số hoạt động theo tháng" bars={y.perMonth} /></S>
          <S span={4}><DataTable title="Sắp diễn ra" rows={y.upcoming} empty="Chưa có hoạt động nào được lên lịch."
            cols={[{ head: "Hoạt động", cell: (a) => <>{a.title}<br /><span className="sub">{a.location}</span></> }, { head: "Giờ", cell: (a) => fmtDateTime(a.startAt) }, { head: "Đăng ký", cell: (a) => (a.maxParticipants ? `${a._count.registrations}/${a.maxParticipants}` : a._count.registrations), align: "right" }]} /></S>
        </Row>
        <div style={{ marginTop: 14 }}><DataTable title="Hoạt động gần đây" rows={y.recent} empty="Chưa có hoạt động."
          cols={[{ head: "Hoạt động", cell: (a) => <>{a.title}<br /><span className="sub">{a.category} · {a.location}</span></> }, { head: "Ngày", cell: (a) => fmtDateTime(a.startAt) }, { head: "Đăng ký", cell: (a) => a.regs, align: "right" }, { head: "Điểm danh", cell: (a) => a.att, align: "right" }, { head: "Tỷ lệ", cell: (a) => (a.regs ? `${a.rate.toFixed(0)}%` : "—"), align: "right" }]} /></div>
      </Section>
      <Section title="Đoàn viên và chi đoàn">
        <Row>
          <S span={4}><BarList title="Số thành viên theo chi đoàn" bars={y.byDept} /></S>
          <S span={4}><BarList title="Thi đua chi đoàn (30 ngày)" bars={y.emulation} empty="Chưa có điểm thi đua." /></S>
          <S span={4}><DataTable title="Điểm rèn luyện cao nhất" rows={y.topPoints} empty="Chưa có dữ liệu." cols={[{ head: "Thành viên", cell: (m) => <>{m.fullName}<br /><span className="sub">{m.department.name}</span></> }, { head: "Điểm", cell: (m) => m.totalPoints, align: "right" }]} /></S>
        </Row>
      </Section>
      <Section title="Nề nếp">
        <Row>
          <S span={4}><Columns title="Vi phạm theo tuần (8 tuần)" bars={y.violationWeeks} /></S>
          <S span={4}><Donut title="Vi phạm theo loại (30 ngày)" items={y.violationTypes} centerLabel="vi phạm" empty="Không có vi phạm." /></S>
          <S span={4}><BarList title="Vi phạm theo chi đoàn (30 ngày)" bars={y.violationDepts} /></S>
        </Row>
      </Section>
    </>
  );
}
