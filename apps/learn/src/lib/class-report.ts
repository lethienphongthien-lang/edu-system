import { rows } from "./db";
import { settleExpiredExams } from "./exam-session";

export async function classReport(classId: string, subjectId: string) {
  await settleExpiredExams({ classId });
  const [students, modules, best] = await Promise.all([
    rows<{ id: string; full_name: string; username: string | null; attempts: number; essays: number; pending: number; last_activity: Date | null }>(
      `SELECT s.id, s.full_name, s.username, a.attempts, w.essays, w.pending, greatest(a.latest,w.latest) AS last_activity
       FROM learn.student s
       CROSS JOIN LATERAL (SELECT count(*)::int AS attempts, max(created_at) AS latest FROM learn.attempt WHERE student_id=s.id) a
       CROSS JOIN LATERAL (SELECT count(*)::int AS essays, count(*) FILTER (WHERE score IS NULL)::int AS pending,
           max(submitted_at) AS latest FROM learn.writing_submission WHERE student_id=s.id) w
       WHERE s.class_id=$1 ORDER BY s.full_name,s.id`, [classId]),
    rows<{ id: string; title: string }>("SELECT id, title FROM learn.module WHERE subject_id=$1 AND kind='quiz' ORDER BY position,id", [subjectId]),
    rows<{ student_id: string; column_id: string | null; best: string; n: number }>(
      `SELECT a.student_id, CASE WHEN a.mode='exam' AND a.module_id IS NULL THEN 'exam' ELSE a.module_id::text END AS column_id,
         max(a.score) AS best, count(*)::int AS n
       FROM learn.attempt a JOIN learn.student s ON s.id=a.student_id WHERE s.class_id=$1 GROUP BY 1,2`, [classId]),
  ]);
  if (best.some((entry) => entry.column_id === "exam")) modules.push({ id: "exam", title: "Thi thử" });
  return { students, modules, scores: new Map(best.map((entry) => [`${entry.student_id}:${entry.column_id}`, entry])) };
}

export function csvField(value: string | number | null) {
  let text = String(value ?? "");
  if (/^[\s\uFEFF]*[=+@-]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}
