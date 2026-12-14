import { startCheckout } from "@/actions/billing";
import { PageHeader } from "@/components/ui";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { FREE, MONTHS, PRICES, PRO, vnd } from "@/lib/plans";
import { planInfo } from "@/lib/quota";

export const dynamic = "force-dynamic";
const MSG: Record<string, string> = {
  mon: "Bạn đã dùng hết số môn của gói hiện tại.", lop: "Bạn đã dùng hết số lớp của gói hiện tại.",
};

export default async function Upgrade({ searchParams }: { searchParams: Promise<{ vuot?: string; loi?: string }> }) {
  const t = await requireTeacher();
  const [plan, q, orders] = await Promise.all([planInfo(t.id), searchParams,
    rows<{ months: number; amount: number; status: string; created_at: Date }>("SELECT months, amount, status, created_at FROM learn.orders WHERE teacher_id=$1 ORDER BY created_at DESC LIMIT 10", [t.id])]);
  const active = plan.proUntil && plan.proUntil > new Date();
  return (
    <>
      <PageHeader title="Gói dịch vụ" sub={active ? `Gói Pro còn hạn đến ${plan.proUntil!.toLocaleDateString("vi-VN")}` : "Bạn đang dùng gói miễn phí"} />
      {q.vuot && <p role="alert" style={{ color: "#dc2626", fontWeight: 600 }}>{MSG[q.vuot]} Nâng cấp để tiếp tục.</p>}
      {q.loi === "cauhinh" && <p role="alert" style={{ color: "#dc2626" }}>Thanh toán chưa được cấu hình (thiếu khoá payOS).</p>}
      {q.loi === "payos" && <p role="alert" style={{ color: "#dc2626" }}>Không tạo được liên kết thanh toán, vui lòng thử lại.</p>}
      {q.loi === "1" && <p role="alert" style={{ color: "#dc2626" }}>Gói không hợp lệ.</p>}
      <div className="vx-split">
        <div className="vx-card"><h3 style={{ marginTop: 0 }}>Miễn phí</h3><ul><li>{FREE.subjects} môn học</li><li>{FREE.classes} lớp</li><li>{FREE.students} học sinh</li><li>Đầy đủ loại bài, QR, phòng thi</li></ul></div>
        <div className="vx-card"><h3 style={{ marginTop: 0 }}>Pro</h3><ul><li>{PRO.subjects} môn học</li><li>{PRO.classes} lớp</li><li>{PRO.students} học sinh</li><li>Thanh toán qua payOS, kích hoạt tự động</li></ul></div>
      </div>
      <form action={startCheckout} className="vx-card">
        <b>{active ? "Gia hạn Pro" : "Mua gói Pro"}</b>
        {MONTHS.map((m, i) => (
          <label key={m} className="vx-opt" style={{ cursor: "pointer" }}><input type="radio" name="months" value={m} defaultChecked={i === 0} /><span><b>{m} tháng</b> — {vnd(PRICES[m])}</span></label>
        ))}
        <button className="vx-btn" type="submit" style={{ marginTop: ".6rem" }}>Thanh toán qua payOS</button>
      </form>
      {orders.length > 0 && <div className="vx-card"><b>Đơn gần đây</b><table className="vx-table"><tbody>
        {orders.map((o, i) => <tr key={i}><td>{o.created_at.toLocaleString("vi-VN")}</td><td>{o.months} tháng</td><td>{vnd(o.amount)}</td><td>{o.status === "paid" ? "Đã thanh toán" : o.status === "pending" ? "Chờ thanh toán" : "Đã huỷ"}</td></tr>)}
      </tbody></table></div>}
    </>
  );
}
