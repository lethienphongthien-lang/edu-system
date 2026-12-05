import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { getAuthSecret } from "@/lib/env";
import { SSO_COOKIE, ssoClearCookie, ssoSetCookie, verifySso } from "@edu/auth";

export const SESSION_COOKIE = "doan_session";
export const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  /** Quản trị tối cao (chỉ vai trò ADMIN). ADMIN còn lại là Ban chấp hành Đoàn trường: đủ quyền quản lý nhưng không cấp/thu hồi tài khoản BCH. */
  superAdmin: boolean;
  position: string | null;
  mustChangePassword: boolean;
  memberId: string | null;
  memberCode: string | null;
  /** false: thanh niên (chưa vào Đoàn). Tài khoản không có hồ sơ (Admin) thì true. */
  isDoanVien: boolean;
  avatarUrl: string | null;
  /** Chi đoàn mà bí thư/cờ đỏ phụ trách, chi đoàn của đoàn viên, hoặc chi đoàn mà tài khoản chi đoàn quản lý. Admin = null. */
  departmentId: string | null;
  departmentName: string | null;
};

/**
 * Phiên có "sso" là phiên được cấp cùng cookie cầu nối edu_sso. Cookie cầu nối mất hoặc đổi sang tài khoản khác
 * (đăng xuất/đổi người dùng ở EduConnect) thì phiên này không còn hiệu lực.
 */
function ssoStillValid(claim: unknown, userId: string, jar: Awaited<ReturnType<typeof cookies>>): boolean {
  if (!claim) return true;
  const p = verifySso(jar.get(SSO_COOKIE)?.value);
  return !!p && p.accountId === userId;
}

export async function createSession(userId: string) {
  // Khách (GUEST) chỉ dùng Cổng Đoàn, không tham gia đăng nhập một lần.
  const acct = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true, role: true } });
  const sso = acct && acct.role !== "GUEST" ? ssoSetCookie(userId, acct.passwordHash) : null;
  const token = await new SignJWT(sso ? { sso: 1 } : {})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getAuthSecret());
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
  if (sso) jar.set(sso.name, sso.value, sso.options);
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  const c = ssoClearCookie();
  jar.set(c.name, c.value, c.options);
}

/** Chỉ giải mã JWT (không chạm DB) – để chạy song song các truy vấn khác với việc nạp người dùng. */
export async function getSessionUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    return payload.sub && ssoStillValid(payload.sso, payload.sub, jar) ? payload.sub : null;
  } catch {
    return null;
  }
}

/**
 * Đọc session và nạp lại tài khoản từ DB (để khóa tài khoản có hiệu lực ngay). Gồm cả tài khoản KHÁCH.
 * Chỉ dùng cho các chức năng dành cho khách (trò chơi, hộp thư tư vấn, ôn thi lái xe, trang khách). Mọi chỗ khác dùng getCurrentUser.
 */
export const getCurrentAccount = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let userId: string | undefined;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    userId = payload.sub;
    if (!userId || !ssoStillValid(payload.sso, userId, jar)) return null;
  } catch {
    return null;
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      member: { select: { id: true, code: true, avatarUrl: true, isDoanVien: true, deletedAt: true, departmentId: true, department: { select: { name: true } } } },
      secretaryOf: { select: { id: true, name: true } },
      monitorOf: { select: { department: { select: { id: true, name: true } } } },
      managesDepartment: { select: { id: true, name: true } },
    },
  });
  if (!user || user.status !== "ACTIVE" || user.role === "EXTERNAL" || user.member?.deletedAt) return null; // đoàn viên bị xóa mềm không còn phiên đăng nhập
  const dept = user.secretaryOf ?? user.monitorOf?.department ?? user.managesDepartment ?? null;
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    superAdmin: user.role === "ADMIN" && user.superAdmin,
    position: user.position,
    mustChangePassword: user.mustChangePassword,
    memberId: user.member?.id ?? null,
    memberCode: user.member?.code ?? null,
    isDoanVien: user.member?.isDoanVien ?? true,
    avatarUrl: user.member?.avatarUrl ?? user.avatarUrl ?? null,
    departmentId: dept?.id ?? user.member?.departmentId ?? null,
    departmentName: dept?.name ?? user.member?.department.name ?? null,
  };
});

/**
 * Người dùng của Cổng Đoàn (Admin, bí thư, đoàn viên...). Tài khoản khách luôn bị coi như CHƯA ĐĂNG NHẬP,
 * nên mọi chức năng cũ tự động từ chối khách mà không phải sửa từng chỗ.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const u = await getCurrentAccount();
  return u && u.role !== "GUEST" ? u : null;
}

export async function requireUser(opts: { allowPasswordChange?: boolean; next?: string; allowGuest?: boolean } = {}): Promise<SessionUser> {
  const user = opts.allowGuest ? await getCurrentAccount() : await getCurrentUser();
  if (!user) redirect(opts.next ? `/login?next=${encodeURIComponent(opts.next)}` : "/login");
  if (user.mustChangePassword && !opts.allowPasswordChange) redirect("/change-password");
  return user;
}

export async function requireRole(roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}
