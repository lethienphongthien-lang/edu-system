"use server";
import type { QuizSet } from "@/content/types";
import { requireStudent } from "@/lib/auth";
import { one } from "@/lib/db";
import { assess, type Assessment, type Picks } from "@/lib/assessment";
import type { Grading } from "@/lib/grading";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type QuizResult = { ok: true; id: string; detail: Assessment } | { ok: false; error: string };

export async function submitQuiz(moduleId: string, setId: string, key: string, picked: Picks): Promise<QuizResult> {
  const student = await requireStudent();
  const unavailable = { ok: false, error: "Bài luyện đã thay đổi hoặc không còn khả dụng." } as const;
  if (!UUID.test(moduleId) || !UUID.test(key)) return unavailable;
  const prev = await one<{ id: string; detail: Assessment }>(
    "SELECT id, detail FROM learn.attempt WHERE student_id=$1 AND submission_key=$2 AND mode='quiz'", [student.id, key]);
  if (prev) return { ok: true, ...prev };

  const module = await one<{ title: string; content: QuizSet[]; grading: Grading }>(
    `SELECT m.title, m.content, s.grading FROM learn.module m JOIN learn.subject s ON s.id=m.subject_id
     WHERE m.id=$1 AND m.subject_id=$2 AND m.kind='quiz' AND (m.config->>'visible') IS DISTINCT FROM 'false'`, [moduleId, student.subjectId]);
  const set = module?.content.find((s) => s.id === setId);
  if (!module || !set?.questions.length) return unavailable;
  const detail = assess([{ id: moduleId, title: module.title, sets: [set] }], picked, module.grading);
  const saved = await one<{ id: string; detail: Assessment }>(
    `INSERT INTO learn.attempt(student_id,module_id,title,correct,total,score,detail,submission_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (student_id,submission_key) DO UPDATE SET submission_key=EXCLUDED.submission_key
     RETURNING id, detail`, [student.id, moduleId, set.title, detail.correct, detail.total, detail.score, JSON.stringify(detail), key]);
  return saved ? { ok: true, ...saved } : unavailable;
}
