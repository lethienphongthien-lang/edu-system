import { NextResponse, type NextRequest } from "next/server";
import { SignJWT } from "jose";
import { SSO_COOKIE, safeNext, ssoMatchesPassword, ssoSkipValue, verifySso } from "@edu/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getAuthSecret } from "@/lib/env";
import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Đổi cookie cầu nối edu_sso (do EduConnect đặt) thành phiên của Cổng Đoàn.
 * Kiểm tra lại tài khoản trong DB như lúc đăng nhập: còn hoạt động, không phải EXTERNAL, chưa bị xóa, mật khẩu chưa đổi.
 * Không đổi được thì chỉ đánh dấu bỏ qua và quay về trang đang xem (trang cần đăng nhập sẽ tự chuyển về /login).
 */
export async function GET(req: NextRequest) {
  const back = new URL(safeNext(req.nextUrl.searchParams.get("next")), req.nextUrl.origin);
  const res = NextResponse.redirect(back);
  const token = req.cookies.get(SSO_COOKIE)?.value;
  const skip = () => {
    if (token) res.cookies.set("doan_sso_skip", ssoSkipValue(token), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
    return res;
  };
  const sso = verifySso(token);
  if (!sso) return skip();

  const user = await db.user.findUnique({
    where: { id: sso.accountId },
    select: { id: true, status: true, role: true, passwordHash: true, member: { select: { deletedAt: true } } },
  });
  if (!user || user.status !== "ACTIVE" || user.role === "EXTERNAL" || user.role === "GUEST" || user.member?.deletedAt || !ssoMatchesPassword(sso, user.passwordHash)) return skip();

  const session = await new SignJWT({ sso: 1 }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime(`${SESSION_DAYS}d`).sign(getAuthSecret());
  res.cookies.set(SESSION_COOKIE, session, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 24 * 3600 });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "auth.login_sso", "User", user.id);
  return res;
}
