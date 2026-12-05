import "server-only";
import { cookies } from "next/headers";
import { SSO_COOKIE, ssoMatchesPassword, verifySso } from "@edu/auth";
import { prisma } from "@/lib/prisma";

/** Hiệu trưởng và Hiệu phó được xem dashboard; quản trị tối cao (superAdmin của Cổng Đoàn) cũng xem được. ADMIN thường thì không. */
export const VIEWER_ROLES = ["PRINCIPAL", "VICE_PRINCIPAL"] as const;

/** Vai trò xem dashboard của một hồ sơ EduConnect + tài khoản dùng chung, hoặc undefined nếu không được xem. */
export function viewerRoleOf(roles: readonly string[], account: { role: string; superAdmin: boolean }) {
  return VIEWER_ROLES.find((r) => roles.includes(r)) ?? (account.role === "ADMIN" && account.superAdmin ? ("SUPERADMIN" as const) : undefined);
}

export type ViewerState =
  | { status: "anonymous" }
  | { status: "forbidden"; name: string }
  | { status: "ok"; name: string; role: "PRINCIPAL" | "VICE_PRINCIPAL" | "SUPERADMIN" };

/**
 * Danh tính lấy từ cookie đăng nhập một lần (edu_sso) do EduConnect/Cổng Đoàn đặt; dashboard không có phiên riêng.
 * Mỗi yêu cầu kiểm tra lại trong DB: tài khoản còn hoạt động, không bị khóa tạm, mật khẩu chưa đổi và chưa "đăng xuất mọi nơi".
 */
export async function getViewer(): Promise<ViewerState> {
  const sso = verifySso((await cookies()).get(SSO_COOKIE)?.value);
  if (!sso) return { status: "anonymous" };
  const user = await prisma.user.findUnique({
    where: { accountId: sso.accountId },
    select: {
      email: true, roles: true, isActive: true, lockedUntil: true, tokensValidAfter: true,
      teacher: { select: { fullName: true } },
      account: { select: { passwordHash: true, status: true, fullName: true, role: true, superAdmin: true } },
    },
  });
  if (!user || !user.isActive || user.account.status !== "ACTIVE" || !ssoMatchesPassword(sso, user.account.passwordHash)) return { status: "anonymous" };
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) return { status: "anonymous" };
  if (user.tokensValidAfter && sso.iat * 1000 < user.tokensValidAfter.getTime()) return { status: "anonymous" };
  const name = user.teacher?.fullName ?? user.account.fullName ?? user.email;
  const role = viewerRoleOf(user.roles, user.account);
  return role ? { status: "ok", name, role } : { status: "forbidden", name };
}
