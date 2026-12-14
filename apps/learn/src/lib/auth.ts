import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { appOrigin } from "./origin";
import { one, rows } from "./db";

const COOKIE = "learn_session";
const TTL = 14 * 86400;
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const DUMMY = bcrypt.hashSync("không-tồn-tại", 10);

export type Teacher = { kind: "teacher"; id: string; name: string; email: string; proUntil: Date | null };
export type StudentUser = { kind: "student"; id: string; name: string; classId: string; subjectId: string; className: string };
export type Viewer = Teacher | StudentUser;

export async function startSession(kind: Viewer["kind"], userId: string) {
  const token = randomBytes(32).toString("base64url");
  await rows(`INSERT INTO learn.session(token_hash, kind, user_id, expires_at) VALUES ($1,$2,$3, now() + make_interval(secs => $4))`, [sha(token), kind, userId, TTL]);
  (await cookies()).set(COOKIE, token, { path: "/", httpOnly: true, sameSite: "lax", secure: (await appOrigin()).startsWith("https:"), maxAge: TTL });
}

export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await rows("DELETE FROM learn.session WHERE token_hash=$1", [sha(t)]);
  jar.delete(COOKIE);
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const s = await one<{ kind: string; user_id: string }>("SELECT kind, user_id FROM learn.session WHERE token_hash=$1 AND expires_at>now()", [sha(t)]);
  if (!s) return null;
  if (s.kind === "teacher") {
    const a = await one<{ id: string; full_name: string; email: string; plan_until: Date | null }>("SELECT id, full_name, email, plan_until FROM learn.teacher WHERE id=$1", [s.user_id]);
    return a ? { kind: "teacher", id: a.id, name: a.full_name, email: a.email, proUntil: a.plan_until } : null;
  }
  const a = await one<{ id: string; full_name: string; class_id: string; subject_id: string; cname: string }>(
    `SELECT s.id, s.full_name, s.class_id, c.subject_id, c.name AS cname FROM learn.student s JOIN learn.class c ON c.id=s.class_id WHERE s.id=$1`, [s.user_id]);
  return a ? { kind: "student", id: a.id, name: a.full_name, classId: a.class_id, subjectId: a.subject_id, className: a.cname } : null;
});

export async function requireTeacher(): Promise<Teacher> {
  const v = await getViewer();
  if (!v) redirect("/dang-nhap");
  if (v.kind !== "teacher") redirect("/hoc");
  return v;
}
export async function requireStudent(): Promise<StudentUser> {
  const v = await getViewer();
  if (!v) redirect("/hoc-sinh");
  if (v.kind !== "student") redirect("/gv");
  return v;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
/** So khớp mật khẩu; luôn tốn thời gian như nhau kể cả khi tài khoản không tồn tại. */
export const checkPassword = (p: string, hash: string | null | undefined) => bcrypt.compare(p, hash ?? DUMMY).then((ok) => ok && !!hash);

/** Mã tham gia lớp: dễ đọc, bỏ ký tự dễ nhầm (0/O, 1/I). */
export function newJoinCode(len = 6) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(len);
  return Array.from(b, (x) => abc[x % abc.length]).join("");
}
export function newPassword(len = 6) {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(len), (x) => abc[x % abc.length]).join("");
}
