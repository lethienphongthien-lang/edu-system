import { system } from "@/lib/queries/system";
import { fmtDateTime } from "@/lib/dates";
import { Badge, BarList, DataTable, Section, Stat } from "@/components/ui";

export default async function Page() {
  const s = await system();
  return (
    <>
      <header className="top"><div><h1>Hệ thống</h1><div className="sub">Sức khỏe vận hành, tài khoản và thông báo.</div></div></header>
      <div className="grid">
        <Stat label="Lỗi chưa xử lý" value={s.errorsOpen} tone={s.errorsOpen ? "bad" : "good"} />
        <Stat label="Công việc nền thất bại" value={s.jobsFailed.length} tone={s.jobsFailed.length ? "bad" : "good"} />
        <Stat label="Sự cố đồng bộ 24 giờ" value={s.syncCount24} tone={s.syncCount24 ? "warn" : "good"} />
        <Stat label="Tài khoản hoạt động" value={s.users} note={`${s.sessions24} phiên trong 24 giờ`} />
        <Stat label="Tài khoản bị khóa tạm" value={s.locked} />
        <Stat label="Phụ huynh" value={s.parents} note={`${s.parentsVerified} đã xác minh số điện thoại`} />
      </div>
      <Section title="Vận hành">
        <div className="grid wide">
          <BarList title="Công việc nền 7 ngày theo trạng thái" bars={s.jobs} empty="Chưa có công việc nào." />
          <BarList title="Tin nhắn SMS 7 ngày" bars={s.sms} empty="Chưa gửi SMS nào." />
          <BarList title="Tài khoản theo vai trò" bars={s.usersByRole} />
        </div>
      </Section>
      <Section title="Lỗi và sự cố">
        <DataTable title="Lỗi chưa xử lý" rows={s.errorTop} empty="Không có lỗi nào."
          cols={[{ head: "Nguồn", cell: (e) => <Badge>{e.source}</Badge> }, { head: "Thông báo", cell: (e) => <>{e.message.slice(0, 140)}<br /><span className="sub">{e.route ?? ""}</span></> }, { head: "Số lần", cell: (e) => e.count, align: "right" }, { head: "Gần nhất", cell: (e) => fmtDateTime(e.lastSeenAt) }]} />
        <div style={{ height: 12 }} />
        <div className="grid wide">
          <DataTable title="Công việc nền thất bại" rows={s.jobsFailed} empty="Không có." cols={[{ head: "Loại", cell: (j) => j.type }, { head: "Lỗi", cell: (j) => (j.lastError ?? "").slice(0, 100) }, { head: "Lúc", cell: (j) => fmtDateTime(j.createdAt) }]} />
          <DataTable title="Sự cố đồng bộ Đoàn ↔ EduConnect" rows={s.syncRecent} empty="Không có." cols={[{ head: "Nguồn", cell: (x) => x.source }, { head: "Chi tiết", cell: (x) => x.detail.slice(0, 100) }, { head: "Lúc", cell: (x) => fmtDateTime(x.at) }]} />
        </div>
      </Section>
    </>
  );
}
