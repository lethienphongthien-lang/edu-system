"use server";
import { revalidatePath } from "next/cache";
import type { WritingTask } from "@/content/types";
import { requireStudent, requireTeacher } from "@/lib/auth";
import { one } from "@/lib/db";
import { countWords } from "@/lib/grading";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitWriting(moduleId: string, taskId: string, raw: string) {
  const st = await requireStudent();
  const body = typeof raw === "string" ? raw.replaceAll("\0", "").trim() : "";
  if (!UUID.test(moduleId) || !body || body.length > 40_000) return { ok: false, error: "Hãy nhập bài viết dưới 40.000 ký tự." } as const;
  const existing = await one<{ id: string }>(
    "SELECT id FROM learn.writing_submission WHERE student_id=$1 AND module_id=$2 AND task_id=$3", [st.id, moduleId, taskId]);
  if (existing) return { ok: true, id: existing.id } as const;

  const module = await one<{ content: WritingTask[]; scale: number }>(
    `SELECT m.content, (s.grading->>'scale')::float AS scale FROM learn.module m JOIN learn.subject s ON s.id=m.subject_id
     WHERE m.id=$1 AND m.subject_id=$2 AND m.kind='writing' AND (m.config->>'visible') IS DISTINCT FROM 'false'`, [moduleId, st.subjectId]);
  const task = module?.content.find((t) => t.id === taskId);
  if (!task || !module) return { ok: false, error: "Không tìm thấy đề viết." } as const;
  const words = countWords(body);
  if (words < task.minWords) return { ok: false, error: `Bài viết cần ít nhất ${task.minWords} từ.` } as const;
  const submitted = await one<{ id: string }>(
    `INSERT INTO learn.writing_submission(student_id,module_id,task_id,title,prompt,body,word_count,scale)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (student_id,module_id,task_id) DO UPDATE SET task_id=EXCLUDED.task_id RETURNING id`,
    [st.id, moduleId, taskId, task.title, task.prompt, body, words, module.scale]);
  if (!submitted) return { ok: false, error: "Chưa lưu được bài viết." } as const;
  revalidatePath("/hoc/ket-qua");
  return { ok: true, id: submitted.id } as const;
}

export async function reviewWriting(classId: string, id: string, _: { error?: string; saved?: boolean }, form: FormData): Promise<{ error?: string; saved?: boolean }> {
  const teacher = await requireTeacher();
  const rawScore = String(form.get("score") ?? "").trim().replace(",", ".");
  const score = Number(rawScore);
  const feedback = String(form.get("feedback") ?? "").trim().replaceAll("\0", "");
  if (!UUID.test(classId) || !UUID.test(id)) return { error: "Không tìm thấy bài viết." };
  if (!/^\d+(?:\.\d{1,3})?$/.test(rawScore) || !Number.isFinite(score) || !feedback || feedback.length > 4000) {
    return { error: "Hãy nhập điểm hợp lệ và nhận xét tối đa 4.000 ký tự." };
  }
  const saved = await one<{ id: string }>(
    `UPDATE learn.writing_submission w SET score=$4, feedback=$5, reviewed_at=now()
     FROM learn.student s JOIN learn.class c ON c.id=s.class_id
     WHERE w.id=$1 AND s.id=w.student_id AND c.id=$2 AND c.teacher_id=$3 AND $4::numeric BETWEEN 0 AND w.scale
     RETURNING w.id`, [id, classId, teacher.id, score, feedback]);
  if (!saved) return { error: "Không tìm thấy bài viết hoặc điểm vượt thang điểm." };
  revalidatePath(`/gv/lop/${classId}/bai-nop`);
  return { saved: true };
}
