import { one, transaction, rows } from "./db";
import { extendUntil, PRICES } from "./plans";

export type Order = { id: string; teacher_id: string; order_code: string; months: number; amount: number; status: "pending" | "paid" | "cancelled" };

/** Mã đơn là số nguyên an toàn của JS (payOS yêu cầu số). */
const newCode = () => Number(String(Date.now()).slice(-10)) * 10 + Math.floor(Math.random() * 10);

export async function createOrder(teacherId: string, months: number): Promise<{ id: string; orderCode: number; amount: number }> {
  const amount = PRICES[months];
  if (!amount) throw new Error("Số tháng không hợp lệ");
  await rows("UPDATE learn.orders SET status='cancelled' WHERE teacher_id=$1 AND status='pending'", [teacherId]);
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await one<{ id: string }>(
      "INSERT INTO learn.orders(teacher_id, order_code, months, amount) VALUES ($1,$2,$3,$4) ON CONFLICT (order_code) DO NOTHING RETURNING id", [teacherId, code, months, amount]);
    if (r) return { id: r.id, orderCode: code, amount };
  }
  throw new Error("Không tạo được mã đơn");
}

/** Đánh dấu đã thanh toán và gia hạn gói. An toàn khi gọi lặp (webhook + trang kết quả). */
export async function markOrderPaid(orderCode: number, paidAmount: number): Promise<{ ok: true; already: boolean } | { ok: false; reason: "unknown" | "amount" }> {
  return transaction(async (tx) => {
    const { rows: [o] } = await tx.query<Order>("SELECT * FROM learn.orders WHERE order_code=$1 FOR UPDATE", [orderCode]);
    if (!o) return { ok: false, reason: "unknown" } as const;
    if (o.status === "paid") return { ok: true, already: true } as const;
    if (paidAmount < o.amount) return { ok: false, reason: "amount" } as const;
    const { rows: [t] } = await tx.query<{ plan_until: Date | null }>("SELECT plan_until FROM learn.teacher WHERE id=$1 FOR UPDATE", [o.teacher_id]);
    await tx.query("UPDATE learn.orders SET status='paid', paid_at=now() WHERE id=$1", [o.id]);
    await tx.query("UPDATE learn.teacher SET plan_until=$2 WHERE id=$1", [o.teacher_id, extendUntil(t?.plan_until, o.months)]);
    return { ok: true, already: false } as const;
  });
}
