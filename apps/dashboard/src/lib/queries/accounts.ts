import "server-only";
import { prisma } from "@/lib/prisma";

/** Tên vai trò hiển thị theo từng app. */
export const EDU_ROLE: Record<string, string> = { ADMIN: "Quản trị", PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", HOMEROOM_TEACHER: "GV chủ nhiệm", SUBJECT_TEACHER: "GV bộ môn", LIBRARIAN: "Thủ thư", STUDENT: "Học sinh" };
export const DOAN_ROLE: Record<string, string> = { ADMIN: "Quản trị", SECRETARY: "Bí thư", MONITOR: "Cờ đỏ", MEMBER: "Đoàn viên", DEPARTMENT_ACCOUNT: "TK Chi đoàn", EXTERNAL: "Không vào Cổng Đoàn", GUEST: "Khách" };
export const LIB_ROLE: Record<string, string> = { ADMIN: "Quản trị", LIBRARIAN: "Thủ thư", READER: "Độc giả" };

export type AppKey = "edu" | "doan" | "lib";
export type AccountRow = {
  id: string; username: string; fullName: string; status: string; superAdmin: boolean;
  edu: string[]; eduActive: boolean | null; doan: string | null; lib: string | null;
};

/**
 * Tài khoản dùng chung (public."User") kèm vai trò ở từng app: EduConnect (edu.User.roles, nhiều vai trò),
 * Cổng Đoàn (public.User.role), Thư viện (library."SharedAccount".role: đọc nguồn Thư viện đang dùng,
 * dù là view suy ra hay bảng vai trò riêng). Chỉ đọc.
 */
export async function accountRoles(): Promise<{ rows: AccountRow[]; libraryAvailable: boolean }> {
  const base = await prisma.$queryRaw<{ id: string; username: string; fullName: string; status: string; superAdmin: boolean; doan: string; edu: string[] | null; eduActive: boolean | null }[]>`
    SELECT a.id, a.username, a."fullName", a.status::text AS status, a."superAdmin", a.role::text AS doan,
           u.roles::text[] AS edu, u."isActive" AS "eduActive"
    FROM public."User" a LEFT JOIN edu."User" u ON u."accountId" = a.id
    ORDER BY a."fullName" LIMIT 3000`;
  let lib = new Map<string, string | null>(), libraryAvailable = true;
  try {
    const l = await prisma.$queryRawUnsafe<{ id: string; role: string | null }[]>(`SELECT id, role::text AS role FROM library."SharedAccount"`);
    lib = new Map(l.map((x) => [x.id, x.role]));
  } catch {
    libraryAvailable = false; // chưa cài Thư viện hoặc tài khoản đọc chưa có quyền SELECT trên schema library
  }
  return {
    libraryAvailable,
    rows: base.map((b) => ({
      id: b.id, username: b.username, fullName: b.fullName, status: b.status, superAdmin: b.superAdmin,
      edu: b.edu ?? [], eduActive: b.eduActive, doan: b.doan, lib: lib.get(b.id) ?? null,
    })),
  };
}
