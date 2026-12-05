import { doan } from "@/lib/queries/doan";
import { fmtDateTime } from "@/lib/dates";
import { BarList, Columns, DataTable, Section, Stat } from "@/components/ui";

export default async function Page() {
  const y = await doan();
  return (
    <>
      <header className="top"><div><h1>Đoàn thanh niên</h1><div className="sub">Số liệu từ Cổng thông tin Đoàn. Không phụ thuộc bộ lọc năm học.</div></div></header>
      <div className="grid">
        <Stat label="Đoàn viên" value={y.doanVien} note={`${y.doanRate.toFixed(0)}% trong ${y.total} thành viên`} />
        <Stat label="Thanh niên chưa vào Đoàn" value={y.thanhNien} />
        <Stat label="Hoạt động 30 ngày" value={y.activities30} note={`Điểm danh ${y.attendance30}/${y.registrations30} đăng ký (${y.attendanceRate30.toFixed(0)}%)`} />
        <Stat label="Giờ tình nguyện" value={y.volunteerHours} note={`${y.volunteers} thành viên tham gia`} />
        <Stat label="Vi phạm nề nếp 30 ngày" value={y.violations30} tone={y.violations30 ? "warn" : undefined} />
        <Stat label="Chờ xử lý" value={y.volPending + y.feedbackNew} note={`${y.volPending} yêu cầu tình nguyện · ${y.feedbackNew} góp ý mới`} />
      </div>
      <Section title="Hoạt động">
        <div className="grid wide">
          <Columns title="Số hoạt động theo tháng" bars={y.perMonth} />
          <DataTable title="Sắp diễn ra" rows={y.upcoming} empty="Chưa có hoạt động nào được lên lịch."
            cols={[{ head: "Hoạt động", cell: (a) => <>{a.title}<br /><span className="sub">{a.location}</span></> }, { head: "Giờ", cell: (a) => fmtDateTime(a.startAt) }, { head: "Đăng ký", cell: (a) => (a.maxParticipants ? `${a._count.registrations}/${a.maxParticipants}` : a._count.registrations), align: "right" }]} />
        </div>
        <DataTable title="Hoạt động gần đây" rows={y.recent} empty="Chưa có hoạt động."
          cols={[{ head: "Hoạt động", cell: (a) => <>{a.title}<br /><span className="sub">{a.category} · {a.location}</span></> }, { head: "Ngày", cell: (a) => fmtDateTime(a.startAt) }, { head: "Đăng ký", cell: (a) => a.regs, align: "right" }, { head: "Điểm danh", cell: (a) => a.att, align: "right" }, { head: "Tỷ lệ", cell: (a) => (a.regs ? `${a.rate.toFixed(0)}%` : "—"), align: "right" }]} />
      </Section>
      <Section title="Đoàn viên và chi đoàn">
        <div className="grid wide">
          <BarList title="Số thành viên theo chi đoàn" bars={y.byDept} />
          <BarList title="Thi đua chi đoàn (30 ngày)" bars={y.emulation} empty="Chưa có điểm thi đua." />
          <DataTable title="Điểm rèn luyện cao nhất" rows={y.topPoints} empty="Chưa có dữ liệu." cols={[{ head: "Thành viên", cell: (m) => <>{m.fullName}<br /><span className="sub">{m.department.name}</span></> }, { head: "Điểm", cell: (m) => m.totalPoints, align: "right" }]} />
        </div>
      </Section>
      <Section title="Nề nếp">
        <div className="grid wide">
          <Columns title="Vi phạm theo tuần (8 tuần)" bars={y.violationWeeks} />
          <BarList title="Theo loại (30 ngày)" bars={y.violationTypes} />
          <BarList title="Theo chi đoàn (30 ngày)" bars={y.violationDepts} />
        </div>
      </Section>
    </>
  );
}
