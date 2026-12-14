import crypto from "node:crypto";

/** payOS (https://payos.vn/docs/api/). Cần PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY. Cùng quy trình với mystore. */
const BASE = "https://api-merchant.payos.vn";

export const payosConfigured = () => Boolean(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY);

const hmac = (s: string) => crypto.createHmac("sha256", process.env.PAYOS_CHECKSUM_KEY || "").update(s).digest("hex");
const headers = () => ({ "Content-Type": "application/json", "x-client-id": process.env.PAYOS_CLIENT_ID || "", "x-api-key": process.env.PAYOS_API_KEY || "" });

export type PaymentLink = { checkoutUrl: string; paymentLinkId: string };

export async function createPaymentLink(p: { orderCode: number; amount: number; description: string; returnUrl: string; cancelUrl: string; itemName: string }): Promise<PaymentLink> {
  // Chữ ký gồm đúng 5 trường này, theo thứ tự bảng chữ cái.
  const signature = hmac(`amount=${p.amount}&cancelUrl=${p.cancelUrl}&description=${p.description}&orderCode=${p.orderCode}&returnUrl=${p.returnUrl}`);
  const r = await fetch(`${BASE}/v2/payment-requests`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ orderCode: p.orderCode, amount: p.amount, description: p.description, cancelUrl: p.cancelUrl, returnUrl: p.returnUrl, items: [{ name: p.itemName, quantity: 1, price: p.amount }], signature }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.code !== "00" || !d.data?.checkoutUrl) throw new Error(`payOS: ${d.desc || r.status}`);
  return { checkoutUrl: d.data.checkoutUrl, paymentLinkId: d.data.paymentLinkId };
}

/** Tra cứu trạng thái theo mã đơn của ta ('PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' …). Đây là nguồn đáng tin nhất. */
export async function getPaymentInfo(orderCode: number): Promise<{ status: string; amountPaid: number } | null> {
  const r = await fetch(`${BASE}/v2/payment-requests/${orderCode}`, { headers: headers() });
  const d = await r.json().catch(() => null);
  if (!r.ok || d?.code !== "00" || !d.data) return null;
  return { status: String(d.data.status), amountPaid: Number(d.data.amountPaid || 0) };
}

/** Xác thực webhook: HMAC-SHA256(hex) trên các khóa của `data` xếp theo alphabet, dạng key=value nối bằng &. */
export function verifyWebhook(data: Record<string, unknown> | undefined, signature: unknown, checksumKey = process.env.PAYOS_CHECKSUM_KEY) {
  if (!checksumKey || !data || typeof signature !== "string") return false;
  const str = Object.keys(data).sort().filter((k) => data[k] !== undefined).map((k) => {
    let v: unknown = data[k];
    if (Array.isArray(v)) v = JSON.stringify(v);
    if (v === null || v === undefined || v === "null" || v === "undefined") v = "";
    return `${k}=${v}`;
  }).join("&");
  const expected = crypto.createHmac("sha256", checksumKey).update(str).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
