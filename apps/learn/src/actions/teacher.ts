"use server";
import type { Module } from "@/content/types";
import type { PoolClient } from "pg";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "./auth";
import { hashPassword, newJoinCode, newPassword, requireTeacher } from "@/lib/auth";
import { loadSubject, ownSubject } from "@/lib/content";
import { one, rows, transaction } from "@/lib/db";
import { appendItem, moveItem, parseCards, removeItem, replaceItem } from "@/lib/items";
import { withTeacherQuota } from "@/lib/quota";
import { DEFAULT_GRADING, TEMPLATES } from "@/lib/templates";
import { color, isKind, normalizeGrading, ValidationError, type Kind } from "@/lib/validate";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => {
  if (e instanceof ValidationError) return { ok: false, error: e.message };
  console.error(e);
  return { ok: false, error: "Có lỗi xảy ra, vui lòng thử lại." };
};
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ───────── Môn học ─────────
export async function createSubject(_: FormState, f: FormData): Promise<FormState> {
  const t = await requireTeacher();
  const name = clip(f.get("name"), 100);
  if (!name) return { error: "Hãy nhập tên môn học." };
  const tpl = TEMPLATES.find((x) => x.key === f.get("template")) ?? TEMPLATES[0];
  const result = await withTeacherQuota(t.id, async (tx, p) => {
    if (p.usage.subjects >= p.limits.subjects) return { error: `Gói hiện tại chỉ cho tạo tối đa ${p.limits.subjects} môn. Hãy nâng cấp gói để tạo thêm.` };
    const src = tpl.subject;
    const { rows: [s] } = await tx.query<{ id: string }>(
      "INSERT INTO learn.subject(teacher_id,name,tagline,color,grading) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [t.id, name, src?.tagline ?? "", src?.color ?? "#1945a6", JSON.stringify(src?.grading ?? DEFAULT_GRADING)]);
    const slugToId = new Map<string, string>();
    for (const [i, m] of (src?.modules ?? []).entries()) {
      const mid = await insertTemplateModule(tx, s.id, i, m, `${tpl.key}:${m.slug}`);
      slugToId.set(m.slug, mid);
    }
    if (src?.exam) {
      const ex = { minutes: src.exam.minutes, modules: src.exam.modules.map((x) => slugToId.get(x)).filter(Boolean) };
      await tx.query("UPDATE learn.subject SET exam=$1 WHERE id=$2", [JSON.stringify(ex), s.id]);
    }
    return { id: s.id };
  });
  if (!result.id) return { error: result.error };
  redirect(`/gv/mon/${result.id}?ok=tao-mon`);
}

async function insertTemplateModule(tx: PoolClient, subjectId: string, position: number, m: Module, source: string, visible = true) {
  const content = m.kind === "quiz" ? m.sets : m.kind === "flashcards" ? m.cards : m.tasks;
  const config = { source, visible, ...(m.kind === "flashcards" && m.speakLang ? { speakLang: m.speakLang } : {}) };
  const { rows: [inserted] } = await tx.query<{ id: string }>(
    "INSERT INTO learn.module(subject_id,position,kind,title,descr,color,config,content) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
    [subjectId, position, m.kind, m.title, m.desc, m.color, JSON.stringify(config), JSON.stringify(content)]);
  return inserted.id;
}

export async function importTemplateModules(subjectId: string, _: FormState, form: FormData): Promise<FormState> {
  const teacher = await requireTeacher();
  const template = TEMPLATES.find((t) => t.key === form.get("template"));
  const selection = new Set(form.getAll("modules"));
  const modules = template?.subject?.modules.filter((m) => selection.has(m.slug)) ?? [];
  if (!template || !modules.length) return { error: "Hãy chọn ít nhất một mô-đun." };
  if (!UUID.test(subjectId)) return { error: "Không tìm thấy môn học." };

  const added = await transaction(async (tx) => {
    const subject = await tx.query("SELECT id FROM learn.subject WHERE id=$1 AND teacher_id=$2 FOR UPDATE", [subjectId, teacher.id]);
    if (!subject.rowCount) return false;
    const { rows: existing } = await tx.query<{ position: number; source: string | null }>(
      "SELECT position, config->>'source' AS source FROM learn.module WHERE subject_id=$1 ORDER BY position DESC", [subjectId]);
    const sources = new Set(existing.map((m) => m.source));
    let position = (existing[0]?.position ?? -1) + 1;
    for (const m of modules) {
      const source = `${template.key}:${m.slug}`;
      if (!sources.has(source)) await insertTemplateModule(tx, subjectId, position++, m, source, false);
    }
    return true;
  });
  if (!added) return { error: "Không tìm thấy môn học." };
  revalidatePath(`/gv/mon/${subjectId}`);
  redirect(`/gv/mon/${subjectId}?ok=nhap-mau`);
}

export async function updateSubject(id: string, input: { name: string; tagline: string; color: string; grading: unknown; exam: { enabled: boolean; minutes: number; modules: string[] } }): Promise<Result> {
  const t = await requireTeacher();
  try {
    if (!(await ownSubject(t.id, id))) return { ok: false, error: "Không tìm thấy môn học." };
    const name = clip(input.name, 100);
    if (!name) throw new ValidationError("Tên môn không được để trống");
    const grading = normalizeGrading(input.grading);
    const valid = new Set((await rows<{ id: string }>("SELECT id FROM learn.module WHERE subject_id=$1 AND kind='quiz'", [id])).map((m) => m.id));
    const mods = [...new Set(input.exam.modules.filter((m) => valid.has(m)))];
    const minutes = Math.min(300, Math.max(1, Math.round(Number(input.exam.minutes) || 30)));
    const exam = input.exam.enabled && mods.length ? { minutes, modules: mods } : null;
    await rows("UPDATE learn.subject SET name=$2, tagline=$3, color=$4, grading=$5, exam=$6 WHERE id=$1",
      [id, name, clip(input.tagline, 300), color(input.color), JSON.stringify(grading), exam ? JSON.stringify(exam) : null]);
    revalidatePath(`/gv/mon/${id}`);
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function deleteSubject(id: string) {
  const t = await requireTeacher();
  if (UUID.test(id)) await rows("DELETE FROM learn.subject WHERE id=$1 AND teacher_id=$2", [id, t.id]);
  redirect("/gv/mon?ok=xoa-mon");
}

// ───────── Mô-đun ─────────
const PALETTE = { quiz: "#1945a6", writing: "#b75000", speaking: "#bf000f", flashcards: "#0a3e4b" } as const;

export async function createModule(subjectId: string, _: FormState, f: FormData): Promise<FormState> {
  const t = await requireTeacher();
  const kind = String(f.get("kind") ?? "");
  const title = clip(f.get("title"), 100);
  if (!(await ownSubject(t.id, subjectId))) return { error: "Không tìm thấy môn học." };
  if (!isKind(kind)) return { error: "Hãy chọn loại mô-đun." };
  if (!title) return { error: "Hãy nhập tên mô-đun." };
  const [m] = await rows<{ id: string }>(
    `INSERT INTO learn.module(subject_id, position, kind, title, color) VALUES ($1, COALESCE((SELECT max(position)+1 FROM learn.module WHERE subject_id=$1),0), $2, $3, $4) RETURNING id`,
    [subjectId, kind, title, PALETTE[kind]]);
  redirect(`/gv/mon/${subjectId}/${m.id}?ok=tao-mo-dun`);
}

async function ownModule(teacherId: string, subjectId: string, moduleId: string) {
  if (!UUID.test(moduleId) || !(await ownSubject(teacherId, subjectId))) return null;
  return one<{ id: string; kind: Kind }>("SELECT id, kind FROM learn.module WHERE id=$1 AND subject_id=$2", [moduleId, subjectId]);
}

export async function updateModuleMeta(subjectId: string, moduleId: string, input: { title: string; desc: string; speakLang?: string; visible?: boolean }): Promise<Result> {
  const t = await requireTeacher();
  try {
    const m = await ownModule(t.id, subjectId, moduleId);
    if (!m) return { ok: false, error: "Không tìm thấy mô-đun." };
    const title = clip(input.title, 100);
    if (!title) throw new ValidationError("Tên mô-đun không được để trống");
    const config = {
      ...(m.kind === "flashcards" ? { speakLang: clip(input.speakLang, 12) || null } : {}),
      ...(typeof input.visible === "boolean" ? { visible: input.visible } : {}),
    };
    await rows("UPDATE learn.module SET title=$2, descr=$3, config=config || $4::jsonb, updated_at=now() WHERE id=$1", [moduleId, title, clip(input.desc, 300), JSON.stringify(config)]);
    revalidatePath(`/gv/mon/${subjectId}`);
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function deleteModule(subjectId: string, moduleId: string) {
  const t = await requireTeacher();
  if (await ownModule(t.id, subjectId, moduleId)) {
    await rows("DELETE FROM learn.module WHERE id=$1 AND subject_id=$2", [moduleId, subjectId]);
    await rows(`UPDATE learn.subject SET exam = CASE WHEN jsonb_array_length(COALESCE(exam->'modules','[]') - $2) = 0 THEN NULL ELSE jsonb_set(exam,'{modules}', exam->'modules' - $2) END WHERE id=$1 AND exam IS NOT NULL`, [subjectId, moduleId]);
  }
  redirect(`/gv/mon/${subjectId}?ok=xoa-mo-dun`);
}

// ───────── Mục trong mô-đun (đề, thẻ…) ─────────
/** Đọc-sửa-ghi content trong một giao dịch có khoá dòng. */
async function mutateContent(teacherId: string, subjectId: string, moduleId: string, fn: (content: never[], kind: Kind) => unknown[]) {
  if (!(await ownModule(teacherId, subjectId, moduleId))) throw new ValidationError("Không tìm thấy mô-đun.");
  await transaction(async (tx) => {
    const { rows: [m] } = await tx.query<{ kind: Kind; content: never[] }>("SELECT kind, content FROM learn.module WHERE id=$1 FOR UPDATE", [moduleId]);
    if (!m) throw new ValidationError("Không tìm thấy mô-đun.");
    await tx.query("UPDATE learn.module SET content=$2, updated_at=now() WHERE id=$1", [moduleId, JSON.stringify(fn(m.content, m.kind))]);
  });
  revalidatePath(`/gv/mon/${subjectId}/${moduleId}`);
}

export async function addItem(subjectId: string, moduleId: string, raw: unknown): Promise<Result> {
  const t = await requireTeacher();
  try { await mutateContent(t.id, subjectId, moduleId, (c, k) => appendItem(c, k, raw)); return { ok: true }; } catch (e) { return fail(e); }
}
export async function saveItem(subjectId: string, moduleId: string, itemId: string, raw: unknown): Promise<Result> {
  const t = await requireTeacher();
  try { await mutateContent(t.id, subjectId, moduleId, (c, k) => replaceItem(c, k, itemId, raw)); return { ok: true }; } catch (e) { return fail(e); }
}
export async function deleteItem(subjectId: string, moduleId: string, itemId: string) {
  const t = await requireTeacher();
  await mutateContent(t.id, subjectId, moduleId, (c) => removeItem(c, itemId)).catch(() => {});
  redirect(`/gv/mon/${subjectId}/${moduleId}?ok=xoa-muc`);
}
export async function moveItemAction(subjectId: string, moduleId: string, itemId: string, dir: -1 | 1) {
  const t = await requireTeacher();
  await mutateContent(t.id, subjectId, moduleId, (c) => moveItem(c, itemId, dir)).catch(() => {});
}
export async function importCards(subjectId: string, moduleId: string, _: FormState, f: FormData): Promise<FormState> {
  const t = await requireTeacher();
  const { cards, skipped } = parseCards(String(f.get("text") ?? ""));
  if (!cards.length) return { error: "Chưa có dòng hợp lệ. Mỗi dòng cần dạng: mặt trước | mặt sau" };
  try {
    await mutateContent(t.id, subjectId, moduleId, (c, k) => {
      if (k !== "flashcards") throw new ValidationError("Mô-đun này không phải flashcard.");
      return cards.reduce((acc, card) => appendItem(acc as never[], k, card) as never[], c);
    });
  } catch (e) { return { error: fail(e).error }; }
  redirect(`/gv/mon/${subjectId}/${moduleId}?ok=nhap-the&n=${cards.length}${skipped ? `&bo=${skipped}` : ""}`);
}

// ───────── Lớp & học sinh ─────────
async function ownClass(teacherId: string, classId: string) {
  if (!UUID.test(classId)) return null;
  return one<{ id: string; subject_id: string }>("SELECT id, subject_id FROM learn.class WHERE id=$1 AND teacher_id=$2", [classId, teacherId]);
}

export async function createClass(_: FormState, f: FormData): Promise<FormState> {
  const t = await requireTeacher();
  const subjectId = String(f.get("subject") ?? ""), name = clip(f.get("name"), 100);
  if (!name) return { error: "Hãy nhập tên lớp." };
  if (!(await ownSubject(t.id, subjectId))) return { error: "Hãy chọn môn học." };
  const result = await withTeacherQuota(t.id, async (tx, p) => {
    if (p.usage.classes >= p.limits.classes) return { error: `Gói hiện tại chỉ cho tạo tối đa ${p.limits.classes} lớp. Hãy nâng cấp gói để tạo thêm.` };
    const subject = await tx.query("SELECT id FROM learn.subject WHERE id=$1 AND teacher_id=$2 FOR KEY SHARE", [subjectId, t.id]);
    if (!subject.rowCount) return { error: "Hãy chọn môn học." };
    for (let i = 0; i < 5; i++) {
      const { rows: [created] } = await tx.query<{ id: string }>(
        "INSERT INTO learn.class(teacher_id,subject_id,name,join_code) VALUES ($1,$2,$3,$4) ON CONFLICT (join_code) DO NOTHING RETURNING id", [t.id, subjectId, name, newJoinCode()]);
      if (created) return { id: created.id };
    }
    return { error: "Không tạo được mã lớp, vui lòng thử lại." };
  });
  if (!result.id) return { error: result.error };
  redirect(`/gv/lop/${result.id}/moi?ok=tao-lop`);
}

export async function updateClass(classId: string, name: string): Promise<Result> {
  const t = await requireTeacher();
  const n = clip(name, 100);
  if (!n) return { ok: false, error: "Tên lớp không được để trống." };
  if (!(await ownClass(t.id, classId))) return { ok: false, error: "Không tìm thấy lớp." };
  await rows("UPDATE learn.class SET name=$2 WHERE id=$1", [classId, n]);
  revalidatePath(`/gv/lop/${classId}`);
  return { ok: true };
}

export async function setJoinOpen(classId: string, open: boolean) {
  const t = await requireTeacher();
  if (UUID.test(classId)) await rows("UPDATE learn.class SET join_open=$3 WHERE id=$1 AND teacher_id=$2", [classId, t.id, open]);
  revalidatePath(`/gv/lop/${classId}`);
}

export async function deleteClass(classId: string) {
  const t = await requireTeacher();
  if (UUID.test(classId)) await rows("DELETE FROM learn.class WHERE id=$1 AND teacher_id=$2", [classId, t.id]);
  redirect("/gv/lop?ok=xoa-lop");
}

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "hs";

/** Mỗi dòng một học sinh. Trả về tài khoản vừa tạo (mật khẩu chỉ hiện đúng một lần). */
export async function addStudents(classId: string, names: string): Promise<Result<{ created: { name: string; username: string; password: string }[] }>> {
  const t = await requireTeacher();
  try {
    if (!(await ownClass(t.id, classId))) return { ok: false, error: "Không tìm thấy lớp." };
    const list = names.split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 200);
    if (!list.length) return { ok: false, error: "Hãy nhập ít nhất một họ tên (mỗi dòng một học sinh)." };
    if (list.some((n) => n.length > 80)) return { ok: false, error: "Họ tên tối đa 80 ký tự." };
    const result = await withTeacherQuota(t.id, async (tx, plan) => {
      if (plan.usage.students + list.length > plan.limits.students) {
        return { ok: false, error: `Vượt giới hạn ${plan.limits.students} học sinh của gói hiện tại (đang có ${plan.usage.students}). Nâng cấp gói để thêm.` } as const;
      }
      const klass = await tx.query("SELECT id FROM learn.class WHERE id=$1 AND teacher_id=$2 FOR KEY SHARE", [classId, t.id]);
      if (!klass.rowCount) return { ok: false, error: "Không tìm thấy lớp." } as const;
      const { rows: current } = await tx.query<{ username: string }>("SELECT username FROM learn.student WHERE class_id=$1 AND username IS NOT NULL", [classId]);
      const used = new Set(current.map((r) => r.username));
      const created: { name: string; username: string; password: string }[] = [];
      for (const name of list) {
        const parts = name.split(" ");
        const base = slug(parts[parts.length - 1]) + slug(parts.slice(0, -1).map((p) => p[0]).join(""));
        let username = base, n = 1;
        while (used.has(username)) username = base + ++n;
        used.add(username);
        const password = newPassword();
        await tx.query("INSERT INTO learn.student(class_id, full_name, username, password_hash) VALUES ($1,$2,$3,$4)", [classId, name, username, await hashPassword(password)]);
        created.push({ name, username, password });
      }
      return { ok: true, created } as const;
    });
    if (result.ok) revalidatePath(`/gv/lop/${classId}`);
    return result;
  } catch (e) { return fail(e); }
}

export async function resetStudentPassword(classId: string, studentId: string): Promise<Result<{ username: string; password: string }>> {
  const t = await requireTeacher();
  if (!(await ownClass(t.id, classId)) || !UUID.test(studentId)) return { ok: false, error: "Không tìm thấy lớp." };
  const password = newPassword();
  const [s] = await rows<{ username: string | null }>(
    "UPDATE learn.student SET password_hash=$3 WHERE id=$1 AND class_id=$2 AND username IS NOT NULL RETURNING username", [studentId, classId, await hashPassword(password)]);
  if (!s?.username) return { ok: false, error: "Học sinh vào bằng QR nên không có mật khẩu." };
  await rows("DELETE FROM learn.session WHERE kind='student' AND user_id=$1", [studentId]);
  return { ok: true, username: s.username, password };
}

export async function deleteStudent(classId: string, studentId: string) {
  const t = await requireTeacher();
  if ((await ownClass(t.id, classId)) && UUID.test(studentId)) {
    await rows("DELETE FROM learn.session WHERE kind='student' AND user_id=$1", [studentId]);
    await rows("DELETE FROM learn.student WHERE id=$1 AND class_id=$2", [studentId, classId]);
  }
  redirect(`/gv/lop/${classId}/hoc-sinh?ok=xoa-hs`);
}

export { loadSubject };
