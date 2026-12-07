"use server";
import { revalidatePath } from "next/cache";
import { assertRole, ADMIN_ROLES, type Role } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import * as adminService from "@/modules/admin/admin.service";

const ROLES: Role[] = ["ADMIN", "PRINCIPAL", "VICE_PRINCIPAL", "HOMEROOM_TEACHER", "SUBJECT_TEACHER", "LIBRARIAN", "STUDENT"];
export type RoleAccount = { id: string; name: string; email: string; roles: Role[]; locked: boolean; student: boolean; active: boolean };

/** Hộp thoại Phân quyền: tìm tài khoản (chỉ ADMIN). Tài khoản quản trị bị khóa vai trò; học sinh không đổi vai trò ở đây. */
export async function searchRoleAccounts(q: string): Promise<RoleAccount[]> {
  await assertRole(...ADMIN_ROLES);
  const kw = q.trim().slice(0, 60);
  const rows = await prisma.user.findMany({
    where: kw ? { OR: [{ email: { contains: kw, mode: "insensitive" } }, { teacher: { fullName: { contains: kw, mode: "insensitive" } } }, { student: { fullName: { contains: kw, mode: "insensitive" } } }] } : {},
    orderBy: { email: "asc" }, take: 40,
    select: { id: true, email: true, roles: true, isActive: true, teacher: { select: { fullName: true } }, student: { select: { fullName: true } } },
  });
  return rows.map((u) => ({ id: u.id, name: u.teacher?.fullName ?? u.student?.fullName ?? u.email, email: u.email, roles: u.roles as Role[], active: u.isActive, locked: u.roles.includes("ADMIN"), student: u.roles.includes("STUDENT") }));
}

export async function saveRoleAccount(userId: string, roles: string[]): Promise<{ ok: true } | { error: string }> {
  try {
    const me = await assertRole(...ADMIN_ROLES);
    const clean = roles.filter((r): r is Role => (ROLES as string[]).includes(r));
    if (!clean.length) return { error: "Chọn ít nhất một vai trò" };
    await adminService.updateUserRoles(me, userId, { roles: clean });
    revalidatePath("/tai-khoan");
    revalidatePath(`/tai-khoan/${userId}`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Có lỗi xảy ra" };
  }
}
