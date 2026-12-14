import { NextResponse } from "next/server";
import { markOrderPaid } from "@/lib/orders";
import { verifyWebhook } from "@/lib/payos";

/**
 * payOS gọi vào đây sau khi nhận chuyển khoản. Đặt URL này trong kênh thanh toán của payOS.
 * Luôn trả 2xx với yêu cầu hợp lệ (kể cả đơn lạ như lần kiểm tra kết nối) để payOS không gọi lại.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || !verifyWebhook(body.data, body.signature)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  if (body.success && body.code === "00" && body.data?.code === "00") {
    const r = await markOrderPaid(Number(body.data.orderCode), Number(body.data.amount));
    if (!r.ok && r.reason === "amount") console.error("payOS webhook: số tiền thấp hơn đơn", body.data.orderCode);
  }
  return NextResponse.json({ ok: true });
}
