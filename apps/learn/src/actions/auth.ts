"use server";
import { redirect } from "next/navigation";
import { checkPassword, endSession, getViewer, hashPassword, startSession } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { withTeacherQuota } from "@/lib/quota";
import { resetLoginAttempts, takeLoginAttempt } from "@/lib/login-budget";

export type FormState = { error?: string } | undefined;
const limited = { error: "Bạn đã thử đăng nhập nhiều lần. Vui lòng thử lại sau ít phút." };
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function registerTeacher(_: FormState, f: FormData): Promise<FormState> {
  const name = s(f, "name"), email = s(f, "email").toLowerCase(), password = String(f.get("password") ?? "");
  if (name.length < 2 || name.length > 100) return { error: "Vui lòng nhập họ tên." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return { error: "Email không hợp lệ." };
  if (password.length < 8 || password.length > 100) return { error: "Mật khẩu cần từ 8 đến 100 ký tự." };
  const [t] = await rows<{ id: string }>(
    "INSERT INTO learn.teacher(email, full_name, password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id",
    [email, name, await hashPassword(password)]);
  if (!t) return { error: "Email này đã được đăng ký." };
  await startSession("teacher", t.id);
  redirect("/gv");
}

export async function loginTeacher(_: FormState, f: FormData): Promise<FormState> {
  const email = s(f, "email").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (email.length > 200 || password.length > 100) return { error: "Sai email hoặc mật khẩu." };
  if (!await takeLoginAttempt("teacher", email)) return limited;
  const t = await one<{ id: string; password_hash: string }>("SELECT id, password_hash FROM learn.teacher WHERE email=$1", [email]);
  if (!(await checkPassword(password, t?.password_hash)) || !t) return { error: "Sai email hoặc mật khẩu." };
  await resetLoginAttempts("teacher", email);
  await startSession("teacher", t.id);
  redirect("/gv");
}

export async function loginStudent(_: FormState, f: FormData): Promise<FormState> {
  const code = s(f, "code").toUpperCase(), username = s(f, "username").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (code.length > 20 || username.length > 64 || password.length > 100) return { error: "Sai mã lớp, tên đăng nhập hoặc mật khẩu." };
  const bucket = `${code}:${username}`;
  if (!await takeLoginAttempt("student", bucket)) return limited;
  const st = await one<{ id: string; password_hash: string | null }>(
    `SELECT s.id, s.password_hash FROM learn.student s JOIN learn.class c ON c.id=s.class_id WHERE c.join_code=$1 AND s.username=$2`, [code, username]);
  if (!(await checkPassword(password, st?.password_hash)) || !st) return { error: "Sai mã lớp, tên đăng nhập hoặc mật khẩu." };
  await resetLoginAttempts("student", bucket);
  await startSession("student", st.id);
  redirect("/hoc");
}

/** Học sinh quét QR rồi điền tên, không cần mật khẩu. */
export async function joinByQr(_: FormState, f: FormData): Promise<FormState> {
  const code = s(f, "code").toUpperCase(), name = s(f, "name").replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) return { error: "Vui lòng nhập họ tên (2–80 ký tự)." };
  const c = await one<{ id: string; join_open: boolean; teacher_id: string }>("SELECT id, join_open, teacher_id FROM learn.class WHERE join_code=$1", [code]);
  if (!c) return { error: "Mã lớp không tồn tại." };
  const viewer = await getViewer();
  if (viewer?.kind === "student" && viewer.classId === c.id) redirect("/hoc");
  if (!c.join_open) return { error: "Lớp đang đóng, vui lòng báo giáo viên." };
  const result = await withTeacherQuota(c.teacher_id, async (tx, plan) => {
    const { rows: [current] } = await tx.query<{ join_open: boolean }>("SELECT join_open FROM learn.class WHERE id=$1 FOR UPDATE", [c.id]);
    if (!current?.join_open) return { error: "Lớp đang đóng, vui lòng báo giáo viên." };
    if (plan.usage.students >= plan.limits.students) return { error: "Lớp đã đủ số học sinh tối đa của gói. Vui lòng báo giáo viên." };
    const { rows: [student] } = await tx.query<{ id: string }>("INSERT INTO learn.student(class_id, full_name, via_qr) VALUES ($1,$2,true) RETURNING id", [c.id, name]);
    return { id: student.id };
  });
  if (!result.id) return { error: result.error };
  await startSession("student", result.id);
  redirect("/hoc");
}

export async function logout() {
  await endSession();
  redirect("/");
}
