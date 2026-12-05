"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { audit, getRequestMeta } from "@/lib/audit";
import { createSession, requireUser } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { registerGuestSchema } from "@/lib/validation";
import { guestNext } from "@/lib/guest";

// Giới hạn đăng ký theo IP (bộ nhớ tiến trình, như giới hạn đăng nhập): tối đa 5 tài khoản mỗi IP mỗi giờ.
const regs = new Map<string, number[]>();
const REG_WINDOW = 3600_000;
const REG_MAX = 5;

/** Khách tự đăng ký tài khoản (tên đăng nhập + mật khẩu), tự đăng nhập luôn. */
export async function registerGuestAction(input: unknown, next?: string) {
  return run<{ next: string }>(async () => {
    const parsed = registerGuestSchema.safeParse(input);
    if (!parsed.success) {
      // Ô chống robot bị điền: giả vờ thành công để robot không biết đã bị chặn
      if ((input as { website?: string })?.website) throw new UserError("Không đăng ký được, hãy thử lại sau");
      throw parsed.error;
    }
    const { username, fullName, password } = parsed.data;
    const { ip } = await getRequestMeta();
    const key = ip ?? "?";
    const recent = (regs.get(key) ?? []).filter((t) => Date.now() - t < REG_WINDOW);
    if (recent.length >= REG_MAX) throw new UserError("Bạn đăng ký quá nhiều lần, hãy thử lại sau ít phút");
    // Tên đăng nhập không được trùng tên của tài khoản khác, cũng không được trùng mã đoàn viên (đăng nhập chấp nhận cả mã)
    const taken = await db.user.findFirst({ where: { OR: [{ username }, { member: { is: { code: username.toUpperCase() } } }] }, select: { id: true } });
    if (taken) throw new UserError("Tên đăng nhập này đã có người dùng, hãy chọn tên khác");
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) throw new UserError("Hệ thống chưa cấu hình xong, hãy báo quản trị viên");
    const user = await db.user.create({ data: { username, fullName, passwordHash: await hashPassword(password), role: "GUEST", status: "ACTIVE", mustChangePassword: false }, select: { id: true } });
    regs.set(key, [...recent, Date.now()]);
    await createSession(user.id);
    await audit(user.id, "guest.register", "User", user.id);
    return { data: { next: guestNext(next) } };
  });
}

/** Khách tự xóa tài khoản của mình (kèm hộp thư và tiến độ). Thư tư vấn đã gửi vẫn còn cho Admin nhưng không còn gắn với tài khoản. */
export async function deleteGuestAccountAction() {
  return run(async () => {
    const user = await requireUser({ allowGuest: true });
    if (user.role !== "GUEST") throw new UserError("Chỉ tài khoản khách mới tự xóa được ở đây");
    await audit(user.id, "guest.delete", "User", user.id);
    await db.user.delete({ where: { id: user.id } });
    revalidatePath("/", "layout");
  });
}
