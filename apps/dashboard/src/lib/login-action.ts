"use server";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ssoEnabled, ssoSetCookie } from "@edu/auth";
import { prisma } from "@/lib/prisma";
import { viewerRoleOf } from "@/lib/auth";

export type LoginState = { error?: string };

// Giới hạn đăng nhập sai theo (tên đăng nhập + IP), trong bộ nhớ tiến trình. Dashboard chỉ đọc nên không ghi được bộ đếm khóa vào DB;
// trên serverless mỗi instance đếm riêng, nên đây chỉ là lớp giảm thiểu, không thay thế khóa tạm của EduConnect.
const WINDOW_MS = 15 * 60_000;
const MAX = 8;
const attempts = new Map<string, { n: number; first: number }>();
const DUMMY = "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv";

function blocked(key: string) {
  const e = attempts.get(key);
  if (e && Date.now() - e.first > WINDOW_MS) attempts.delete(key);
  return (attempts.get(key)?.n ?? 0) >= MAX;
}
function fail(key: string) {
  const e = attempts.get(key);
  if (e) e.n++; else attempts.set(key, { n: 1, first: Date.now() });
}

/**
 * Đăng nhập ngay tại dashboard: kiểm tra tài khoản dùng chung rồi đặt cookie cầu nối edu_sso,
 * nên Cổng Đoàn và EduConnect cũng tự nhận phiên. Chỉ cấp cookie cho Hiệu trưởng, Hiệu phó, Quản trị tối cao.
 */
export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!ssoEnabled()) return { error: "Hệ thống chưa cấu hình đăng nhập một lần (EDU_SSO_SECRET)." };
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!username || !password || username.length > 100 || password.length > 200) return { error: "Nhập tên đăng nhập và mật khẩu." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "?";
  const key = `${username.toLowerCase()}|${ip}`;
  if (blocked(key)) return { error: "Nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." };

  const acct = await prisma.doanUser.findFirst({
    where: { username: { in: [username, username.toUpperCase()] } },
    select: { id: true, passwordHash: true, status: true, mustChangePassword: true, role: true, superAdmin: true },
  });
  // So sánh cả khi không có tài khoản để thời gian phản hồi không lộ thông tin.
  const ok = await bcrypt.compare(password, acct?.passwordHash ?? DUMMY);
  if (!acct || !ok) { fail(key); return { error: "Tên đăng nhập hoặc mật khẩu không đúng." }; }
  if (acct.status !== "ACTIVE") return { error: "Tài khoản đã bị khóa. Liên hệ quản trị viên." };

  const edu = await prisma.user.findUnique({ where: { accountId: acct.id }, select: { roles: true, isActive: true, lockedUntil: true } });
  if (!edu || !edu.isActive || (edu.lockedUntil && edu.lockedUntil.getTime() > Date.now())) return { error: "Tài khoản không có quyền xem dashboard." };
  if (!viewerRoleOf(edu.roles, acct)) return { error: "Tài khoản không có quyền xem dashboard (chỉ Hiệu trưởng, Hiệu phó và Quản trị tối cao)." };
  if (acct.mustChangePassword) return { error: "Tài khoản đang dùng mật khẩu được cấp. Hãy đăng nhập ở EduConnect để đổi mật khẩu trước, rồi quay lại đây." };

  const sso = ssoSetCookie(acct.id, acct.passwordHash);
  if (!sso) return { error: "Không tạo được phiên đăng nhập." };
  attempts.delete(key);
  (await cookies()).set(sso.name, sso.value, sso.options);
  redirect("/");
}
