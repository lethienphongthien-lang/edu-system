import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { one } from "@/lib/db";
import { markOrderPaid } from "@/lib/orders";
import { getPaymentInfo } from "@/lib/payos";
import { Page } from "@/components/Page";

export const dynamic = "force-dynamic";

/** payOS đưa người dùng về đây. Không tin tham số URL: hỏi lại payOS rồi mới cộng gói (webhook có thể đến trước hoặc sau). */
export default async function Result({ searchParams }: { searchParams: Promise<{ orderCode?: string; cancel?: string }> }) {
  const t = await requireTeacher();
  const q = await searchParams;
  const order = await one<{ order_code: string; status: string; amount: number }>(
    q.orderCode && /^\d+$/.test(q.orderCode)
      ? "SELECT order_code, status, amount FROM learn.orders WHERE teacher_id=$1 AND order_code=$2"
      : "SELECT order_code, status, amount FROM learn.orders WHERE teacher_id=$1 ORDER BY created_at DESC LIMIT 1",
    q.orderCode && /^\d+$/.test(q.orderCode) ? [t.id, q.orderCode] : [t.id]);
  let status = order?.status ?? "none";
  if (order && status === "pending" && !q.cancel) {
    const info = await getPaymentInfo(Number(order.order_code));
    if (info?.status === "PAID") {
      const r = await markOrderPaid(Number(order.order_code), info.amountPaid);
      if (r.ok) status = "paid";
    }
  }
  const msg = status === "paid" ? ["Thanh toán thành công", "Gói Pro đã được kích hoạt cho tài khoản của bạn."]
    : q.cancel || status === "cancelled" ? ["Đã huỷ thanh toán", "Bạn chưa bị trừ tiền. Có thể thử lại bất cứ lúc nào."]
    : ["Đang chờ xác nhận", "Nếu bạn đã chuyển khoản, gói sẽ được kích hoạt trong ít phút. Tải lại trang để kiểm tra."];
  return (
    <Page title={msg[0]} back={["Về trang giáo viên", "/gv"]}>
      <div className="vx-card"><p>{msg[1]}</p><Link className="vx-btn" href="/gv">Tiếp tục</Link></div>
    </Page>
  );
}
