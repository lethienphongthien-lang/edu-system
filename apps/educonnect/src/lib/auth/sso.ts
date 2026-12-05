import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { SSO_COOKIE, ssoSetCookie, verifySso } from "@edu/auth";
import { db } from "@/lib/db";
import { credentialOfUser } from "@/modules/account/account.repository";

/** Cookie cầu nối và mã tài khoản dùng chung cho một người dùng EduConnect vừa xác thực. Cả hai null nếu SSO tắt. */
export async function ssoFor(userId: string) {
  if (!process.env.EDU_SSO_SECRET) return { cookie: null, accountId: null };
  const c = await credentialOfUser(db, userId);
  return { cookie: ssoSetCookie(c.accountId, c.passwordHash), accountId: c.accountId };
}

/**
 * Phiên mang claim "sso" chỉ còn hiệu lực khi cookie cầu nối vẫn còn và vẫn của đúng tài khoản đó
 * (đăng xuất hoặc đổi người dùng ở Cổng Đoàn thì phiên này cũng hết).
 */
export function ssoClaimValid(claim: string | undefined, cookieValue: string | undefined): boolean {
  if (!claim) return true;
  return verifySso(cookieValue)?.accountId === claim;
}
export async function ssoClaimValidInPage(claim: string | undefined) {
  return ssoClaimValid(claim, (await cookies()).get(SSO_COOKIE)?.value);
}
export function ssoClaimValidInRequest(claim: string | undefined, request: NextRequest) {
  return ssoClaimValid(claim, request.cookies.get(SSO_COOKIE)?.value);
}
