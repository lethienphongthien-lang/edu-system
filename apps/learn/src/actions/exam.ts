"use server";
import { requireStudent } from "@/lib/auth";
import { examParts, type ExamSnapshot } from "@/lib/assessment";
import { loadSubject } from "@/lib/content";
import { transaction } from "@/lib/db";
import { examResult, examView, type ExamRow } from "@/lib/exam-session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const unavailable = { ok: false, error: "Không tìm thấy lượt thi." } as const;

export async function startExam() {
  const st = await requireStudent();
  const subject = (await loadSubject(st.subjectId, true))?.subject;
  const parts = subject?.exam ? examParts(subject) : [];
  return transaction(async (tx) => {
    await tx.query("SELECT id FROM learn.student WHERE id=$1 FOR UPDATE", [st.id]);
    const { rows: [existing] } = await tx.query<ExamRow>(
      "SELECT *, clock_timestamp() AS server_now FROM learn.exam_session WHERE student_id=$1 AND result_id IS NULL FOR UPDATE", [st.id]);
    if (existing) return { ok: true, session: examView(existing) } as const;
    if (!subject?.exam || !parts.length) return { ok: false, error: "Giáo viên chưa cấu hình đề thi có câu hỏi." } as const;

    const snapshot: ExamSnapshot = { title: `Thi thử · ${subject.name}`, grading: subject.grading, parts, minutes: subject.exam.minutes };
    const { rows: [row] } = await tx.query<ExamRow>(
      `INSERT INTO learn.exam_session(student_id,snapshot,expires_at) VALUES ($1,$2,clock_timestamp() + make_interval(mins => $3))
       RETURNING *, clock_timestamp() AS server_now`, [st.id, JSON.stringify(snapshot), snapshot.minutes]);
    return { ok: true, session: examView(row) } as const;
  });
}

export async function saveExamChoice(id: string, key: string, choice: number) {
  const st = await requireStudent();
  if (!UUID.test(id) || !/^\d+:\d+:\d+$/.test(key) || !Number.isInteger(choice)) return unavailable;
  return transaction(async (tx) => {
    const { rows: [row] } = await tx.query<ExamRow>(
      "SELECT * FROM learn.exam_session WHERE id=$1 AND student_id=$2 FOR UPDATE", [id, st.id]);
    if (!row) return unavailable;
    const { rows: [clock] } = await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now");
    if (row.result_id || row.expires_at <= clock.now) return { ok: true, result: await examResult(tx, row) } as const;
    const [p, s, q] = key.split(":").map(Number);
    const question = row.snapshot.parts[p]?.sets[s]?.questions[q];
    if (!question || choice < 0 || choice >= question.options.length) return unavailable;

    await tx.query("UPDATE learn.exam_session SET picked=picked || $2::jsonb WHERE id=$1", [id, JSON.stringify({ [key]: choice })]);
    return { ok: true, result: null } as const;
  });
}

export async function finishExam(id: string) {
  const st = await requireStudent();
  if (!UUID.test(id)) return unavailable;
  return transaction(async (tx) => {
    const { rows: [row] } = await tx.query<ExamRow>(
      "SELECT * FROM learn.exam_session WHERE id=$1 AND student_id=$2 FOR UPDATE", [id, st.id]);
    return row ? { ok: true, result: await examResult(tx, row) } as const : unavailable;
  });
}
