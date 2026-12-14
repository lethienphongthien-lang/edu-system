"use server";
import { redirect } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { appOrigin } from "@/lib/origin";
import { createOrder } from "@/lib/orders";
import { createPaymentLink, payosConfigured } from "@/lib/payos";
import { PRICES } from "@/lib/plans";

/** Tạo đơn và chuyển sang trang thanh toán payOS. Số tiền do server quyết định theo số tháng. */
export async function startCheckout(f: FormData) {
  const t = await requireTeacher();
  const months = Number(f.get("months"));
  if (!PRICES[months]) redirect("/gv/nang-cap?loi=1");
  if (!payosConfigured()) redirect("/gv/nang-cap?loi=cauhinh");
  const order = await createOrder(t.id, months);
  const origin = await appOrigin();
  let url: string;
  try {
    const link = await createPaymentLink({
      orderCode: order.orderCode, amount: order.amount,
      description: `LN${order.orderCode}`.slice(0, 9), // tối đa 9 ký tự với tài khoản ngân hàng không liên kết qua payOS
      returnUrl: `${origin}/thanh-toan/ket-qua`, cancelUrl: `${origin}/thanh-toan/ket-qua?cancel=1`,
      itemName: `Goi Pro ${months} thang`,
    });
    await rows("UPDATE learn.orders SET checkout_url=$2, payment_link_id=$3 WHERE id=$1", [order.id, link.checkoutUrl, link.paymentLinkId]);
    url = link.checkoutUrl;
  } catch (e) {
    console.error("payOS tạo link thất bại", e);
    await rows("UPDATE learn.orders SET status='cancelled' WHERE id=$1", [order.id]);
    redirect("/gv/nang-cap?loi=payos");
  }
  redirect(url);
}
