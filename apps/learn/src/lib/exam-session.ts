import type { PoolClient } from "pg";
import { assess, publicParts, type Assessment, type ExamSnapshot, type Picks } from "./assessment";
import { one, transaction } from "./db";

export type ExamRow = {
  id: string; student_id: string; snapshot: ExamSnapshot; picked: Picks;
  expires_at: Date; result_id: string | null; server_now: Date;
};

export function examView(row: ExamRow) {
  return {
    id: row.id,
    parts: publicParts(row.snapshot.parts),
    picked: row.picked,
    seconds: Math.max(0, Math.ceil((row.expires_at.getTime() - row.server_now.getTime()) / 1000)),
  };
}

export type ExamView = ReturnType<typeof examView>;

export async function activeExam(studentId: string) {
  return one<ExamRow>("SELECT *, clock_timestamp() AS server_now FROM learn.exam_session WHERE student_id=$1 AND result_id IS NULL", [studentId]);
}

export async function examResult(tx: PoolClient, row: ExamRow) {
  if (row.result_id) {
    const { rows: [result] } = await tx.query<{ id: string; detail: Assessment }>("SELECT id, detail FROM learn.attempt WHERE id=$1", [row.result_id]);
    return result;
  }
  const detail = assess(row.snapshot.parts, row.picked, row.snapshot.grading);
  const { rows: [result] } = await tx.query<{ id: string; detail: Assessment }>(
    `INSERT INTO learn.attempt(student_id,title,correct,total,score,mode,detail,created_at)
     VALUES ($1,$2,$3,$4,$5,'exam',$6,least(clock_timestamp(),$7)) RETURNING id, detail`,
    [row.student_id, row.snapshot.title, detail.correct, detail.total, detail.score, JSON.stringify(detail), row.expires_at]);
  await tx.query("UPDATE learn.exam_session SET result_id=$2 WHERE id=$1", [row.id, result.id]);
  return result;
}

export async function settleExpiredExams(scope: { studentId: string } | { classId: string }) {
  const byStudent = "studentId" in scope;
  await transaction(async (tx) => {
    const { rows: expired } = await tx.query<ExamRow>(
      `SELECT e.* FROM learn.exam_session e JOIN learn.student s ON s.id=e.student_id
       WHERE ${byStudent ? "s.id" : "s.class_id"}=$1 AND e.result_id IS NULL AND e.expires_at <= clock_timestamp()
       ORDER BY e.id FOR UPDATE OF e`, [byStudent ? scope.studentId : scope.classId]);
    for (const row of expired) await examResult(tx, row);
  });
}
