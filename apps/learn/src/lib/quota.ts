import type { PoolClient } from "pg";
import { pool, transaction } from "./db";
import { limitsFor, type Limits } from "./plans";

export type Usage = { subjects: number; classes: number; students: number };

export async function planInfo(teacherId: string, conn: PoolClient | typeof pool = pool): Promise<{ proUntil: Date | null; limits: Limits; usage: Usage }> {
  const { rows: [usage] } = await conn.query<{ plan_until: Date | null; subjects: number; classes: number; students: number }>(
    `SELECT t.plan_until,
       (SELECT count(*)::int FROM learn.subject WHERE teacher_id=t.id) AS subjects,
       (SELECT count(*)::int FROM learn.class WHERE teacher_id=t.id) AS classes,
       (SELECT count(*)::int FROM learn.student s JOIN learn.class c ON c.id=s.class_id WHERE c.teacher_id=t.id) AS students
     FROM learn.teacher t WHERE t.id=$1`, [teacherId]);
  if (!usage) throw new Error("Không tìm thấy giáo viên");
  const { plan_until: proUntil, subjects, classes, students } = usage;
  return { proUntil, limits: limitsFor(proUntil), usage: { subjects, classes, students } };
}

export function withTeacherQuota<T>(teacherId: string, run: (tx: PoolClient, plan: Awaited<ReturnType<typeof planInfo>>) => Promise<T>) {
  return transaction(async (tx) => {
    await tx.query("SELECT id FROM learn.teacher WHERE id=$1 FOR UPDATE", [teacherId]);
    return run(tx, await planInfo(teacherId, tx));
  });
}
