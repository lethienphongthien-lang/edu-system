import { NextResponse, type NextRequest } from "next/server";
import { SSO_COOKIE, safeNext, ssoSkipValue, verifySso } from "@edu/auth";
import { signSessionToken } from "@/lib/auth/jwt";
import { SESSION_COOKIE_NAME } from "@/lib/auth/request-session";
import * as authService from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

/**
 * Đổi cookie cầu nối edu_sso (do Cổng Đoàn đặt) thành phiên EduConnect.
 * Không đổi được thì chỉ đánh dấu bỏ qua và quay về trang đang xem (trang cần đăng nhập sẽ tự chuyển về /login).
 */
export async function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.nextUrl.origin));
  const token = request.cookies.get(SSO_COOKIE)?.value;
  const skip = () => {
    if (token) res.cookies.set("educonnect_sso_skip", ssoSkipValue(token), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
    return res;
  };
  const sso = verifySso(token);
  if (!sso) return skip();
  const user = await authService.loginBySso(sso).catch(() => null);
  if (!user) return skip();
  const sid = await authService.startSession(user.userId, request.headers.get("user-agent"), request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: signSessionToken({ ...user, sid, sso: sso.accountId }),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
