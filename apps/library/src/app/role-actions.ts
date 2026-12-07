"use server";
import { allowsLocalAccounts, requireAdmin, type Role } from "@/lib/auth";
import { activity } from "@/lib/circulation";
import { rows, transaction } from "@/lib/db";

export type RoleAccount = { id: string; name: string; username: string; role: Role | null; override: boolean; locked: boolean };
export type RoleList = { shared: boolean; accounts: RoleAccount[] };

/**
 * Hộp thoại Phân quyền (chỉ Admin Thư viện). Hai chế độ:
 * - dùng chung tài khoản: vai trò Thư viện lưu riêng ở library."AccountRole" (ghi đè vai trò mặc định theo hồ sơ), không còn phụ thuộc EduConnect;
 * - độc lập: tài khoản nội bộ library."LocalAccount".
 */
export async function listRoleAccounts(q: string): Promise<RoleList> {
  const me = await requireAdmin();
  const kw = q.trim().slice(0, 60);
  if (await allowsLocalAccounts()) {
    const a = await rows<{ id: string; username: string; fullName: string; role: Role }>(
      `SELECT id, username, "fullName", role FROM library."LocalAccount" WHERE ($1='' OR concat_ws(' ',username,"fullName") ILIKE '%'||$1||'%') ORDER BY username LIMIT 40`, [kw]);
    return { shared: false, accounts: a.map((x) => ({ id: x.id, name: x.fullName, username: x.username, role: x.role, override: false, locked: x.role === "READER" || x.id === me.id })) };
  }
  const a = await rows<{ id: string; username: string; fullName: string; role: Role | null; ov: string | null; enabled: boolean }>(
    `SELECT s.id, s.username, s."fullName", s.role, r.role AS ov, s.enabled FROM library."SharedAccount" s
     LEFT JOIN library."AccountRole" r ON r."accountId" = s.id
     WHERE s.enabled AND ($1='' OR concat_ws(' ',s.username,s."fullName") ILIKE '%'||$1||'%') ORDER BY s."fullName" LIMIT 40`, [kw]);
  return { shared: true, accounts: a.map((x) => ({ id: x.id, name: x.fullName, username: x.username, role: x.role, override: !!x.ov, locked: x.id === me.id })) };
}

/** role = null: bỏ ghi đè, về vai trò mặc định (chỉ chế độ dùng chung). */
export async function saveRoleAccount(id: string, role: string | null): Promise<{ ok: true } | { error: string }> {
  try {
    const me = await requireAdmin();
    if (id === me.id) return { error: "Không thể đổi vai trò của chính mình." };
    if (role !== null && !["ADMIN", "LIBRARIAN"].includes(role)) return { error: "Vai trò không hợp lệ." };
    if (await allowsLocalAccounts()) {
      if (role === null) return { error: "Chọn vai trò." };
      await transaction(async (tx) => {
        const { rows: [a] } = await tx.query<{ role: string }>('SELECT role FROM library."LocalAccount" WHERE id=$1 FOR UPDATE', [id]);
        if (!a) throw new Error("Không tìm thấy tài khoản.");
        if (a.role === "READER") throw new Error("Tài khoản bạn đọc gắn với thẻ bạn đọc, không đổi vai trò ở đây.");
        await tx.query('UPDATE library."LocalAccount" SET role=$2 WHERE id=$1', [id, role]);
        await tx.query('DELETE FROM library."LocalSession" WHERE "accountId"=$1', [id]);
        await activity(tx, me.id, "ROLE_SET", id, role);
      });
    } else {
      await transaction(async (tx) => {
        const { rows: [a] } = await tx.query<{ id: string }>('SELECT id FROM library."SharedAccount" WHERE id=$1 AND enabled', [id]);
        if (!a) throw new Error("Không tìm thấy tài khoản.");
        if (role === null) await tx.query('DELETE FROM library."AccountRole" WHERE "accountId"=$1', [id]);
        else await tx.query(`INSERT INTO library."AccountRole" ("accountId",role,"updatedBy") VALUES ($1,$2,$3)
          ON CONFLICT ("accountId") DO UPDATE SET role=EXCLUDED.role, "updatedBy"=EXCLUDED."updatedBy", "updatedAt"=now()`, [id, role, me.id]);
        await activity(tx, me.id, "ROLE_SET", id, role ?? "DEFAULT");
      });
    }
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Có lỗi xảy ra." };
  }
}
