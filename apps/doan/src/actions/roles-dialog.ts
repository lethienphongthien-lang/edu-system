"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { requireRole } from "@/lib/auth/session";
import { assignClassOfficer, type Office } from "@/lib/services/class-officers";
import { appointTeacher, changeLeaderStatus, editLeader } from "@/lib/services/union-leaders";
import { sharedTeachers } from "@/lib/services/edu-integration";

export type OfficeAccount = { memberId: string; name: string; code: string; dept: string; doanVien: boolean; secretary: boolean; monitor: boolean; president: boolean };

/** Hộp thoại Phân quyền (chỉ ADMIN): tìm học sinh/đoàn viên và xem chức danh Bí thư, Cờ đỏ, Lớp trưởng của họ ở Chi đoàn. */
export async function searchOfficeAccounts(q: string): Promise<OfficeAccount[]> {
  await requireRole(["ADMIN"]);
  const kw = q.trim().slice(0, 60);
  const rows = await db.member.findMany({
    where: { status: "ACTIVE", deletedAt: null, user: { status: "ACTIVE" }, ...(kw ? { OR: [{ fullName: { contains: kw, mode: "insensitive" } }, { code: { contains: kw, mode: "insensitive" } }] } : {}) },
    orderBy: [{ department: { name: "asc" } }, { fullName: "asc" }], take: 40,
    select: { id: true, fullName: true, code: true, isDoanVien: true, userId: true, department: { select: { name: true, secretaryId: true, presidentId: true } }, user: { select: { role: true, monitorOf: { select: { id: true } } } } },
  });
  return rows.map((m) => ({
    memberId: m.id, name: m.fullName, code: m.code, dept: m.department.name, doanVien: m.isDoanVien,
    secretary: m.department.secretaryId === m.userId, monitor: !!m.user.monitorOf, president: m.department.presidentId === m.userId,
  }));
}

export async function setOfficeAction(memberId: string, office: Office, on: boolean) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    if (!["SECRETARY", "RED_MONITOR", "PRESIDENT"].includes(office)) throw new UserError("Chức danh không hợp lệ");
    const m = await db.member.findUnique({ where: { id: memberId }, select: { departmentId: true } });
    if (!m) throw new UserError("Không tìm thấy học sinh");
    await assignClassOfficer(admin.id, m.departmentId, office, memberId, !on);
    revalidatePath("/departments"); revalidatePath(`/departments/${m.departmentId}`);
    return { message: "Đã cập nhật" };
  });
}

export type BchPerson = { id: string; name: string; username: string; position: string | null; bch: boolean; locked: boolean; teacher: boolean };

/** Ban chấp hành Đoàn trường: các tài khoản BCH hiện có và giáo viên (EduConnect) có thể bổ nhiệm. Chỉ ADMIN xem; chỉ quản trị tối cao được sửa. */
export async function searchBch(q: string): Promise<{ canEdit: boolean; people: BchPerson[] }> {
  const me = await requireRole(["ADMIN"]);
  const kw = q.trim().slice(0, 60).toLowerCase();
  const match = (p: { name: string; username: string }) => !kw || p.name.toLowerCase().includes(kw) || p.username.toLowerCase().includes(kw);
  const [leaders, teachers] = await Promise.all([
    db.user.findMany({ where: { role: "ADMIN", superAdmin: false }, orderBy: { createdAt: "asc" }, select: { id: true, fullName: true, username: true, position: true, status: true } }),
    sharedTeachers(),
  ]);
  const teacherIds = new Set(teachers.map((t) => t.accountId));
  const bch: BchPerson[] = leaders.map((l) => ({ id: l.id, name: l.fullName, username: l.username, position: l.position, bch: true, locked: l.status !== "ACTIVE", teacher: teacherIds.has(l.id) }));
  const bchIds = new Set(leaders.map((l) => l.id));
  const more: BchPerson[] = teachers.filter((t) => t.eligible && !bchIds.has(t.accountId)).map((t) => ({ id: t.accountId, name: t.fullName, username: t.username, position: null, bch: false, locked: false, teacher: true }));
  return { canEdit: me.superAdmin, people: [...bch, ...more].filter(match).slice(0, 60) };
}

/** position = null: thu hồi quyền BCH. Có chức danh: bổ nhiệm giáo viên hoặc đổi chức danh người đã là BCH. */
export async function setBchAction(accountId: string, position: string | null) {
  return run(async () => {
    const me = await requireRole(["ADMIN"]);
    const u = await db.user.findUnique({ where: { id: accountId }, select: { role: true, superAdmin: true, status: true } });
    if (!u || u.superAdmin) throw new UserError("Không tìm thấy tài khoản");
    const isBch = u.role === "ADMIN";
    if (position === null) {
      if (!isBch) throw new UserError("Tài khoản không thuộc BCH");
      await changeLeaderStatus(me.id, accountId, "LOCKED");
    } else {
      const p = position.trim();
      if (p.length < 2 || p.length > 60) throw new UserError("Chức danh từ 2 đến 60 ký tự");
      if (isBch) await editLeader(me.id, accountId, { position: p });
      else await appointTeacher(me.id, accountId, p);
    }
    revalidatePath("/settings"); revalidatePath("/accounts");
    return { message: "Đã cập nhật" };
  });
}
