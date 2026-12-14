import { notFound } from "next/navigation";
import type { ModuleRow, SubjectRow } from "./content";
import { requireTeacher } from "./auth";
import { one, rows } from "./db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Các hàm dưới đây đều 404 nếu id sai định dạng hoặc không thuộc giáo viên đang đăng nhập. */
export async function getSubject(id: string): Promise<{ teacherId: string; subject: SubjectRow }> {
  const t = await requireTeacher();
  if (!UUID.test(id)) notFound();
  const subject = await one<SubjectRow>("SELECT * FROM learn.subject WHERE id=$1 AND teacher_id=$2", [id, t.id]);
  if (!subject) notFound();
  return { teacherId: t.id, subject };
}

export async function getModule(subjectId: string, moduleId: string) {
  const s = await getSubject(subjectId);
  if (!UUID.test(moduleId)) notFound();
  const module = await one<ModuleRow>("SELECT * FROM learn.module WHERE id=$1 AND subject_id=$2", [moduleId, subjectId]);
  if (!module) notFound();
  return { ...s, module };
}

export type ClassRow = { id: string; name: string; join_code: string; join_open: boolean; subject_id: string; subject: string };
export async function getClass(id: string): Promise<{ teacherId: string; cls: ClassRow }> {
  const t = await requireTeacher();
  if (!UUID.test(id)) notFound();
  const cls = await one<ClassRow>(
    "SELECT c.id, c.name, c.join_code, c.join_open, c.subject_id, s.name AS subject FROM learn.class c JOIN learn.subject s ON s.id=c.subject_id WHERE c.id=$1 AND c.teacher_id=$2", [id, t.id]);
  if (!cls) notFound();
  return { teacherId: t.id, cls };
}

export const KIND_LABEL = { quiz: "Trắc nghiệm", writing: "Viết", speaking: "Nói", flashcards: "Flashcard" } as const;
export const KIND_DESC = {
  quiz: "Câu hỏi nhiều lựa chọn, có thể kèm đoạn văn hoặc bài nghe. Tự chấm điểm.",
  writing: "Đề viết có đếm từ và đồng hồ.", speaking: "Đề nói: chuẩn bị, ghi âm và nghe lại.",
  flashcards: "Thẻ ghi nhớ lặp lại ngắt quãng.",
} as const;

export const moduleCount = (subjectIds: string[]) =>
  rows<{ subject_id: string; n: number }>("SELECT subject_id, count(*)::int AS n FROM learn.module WHERE subject_id = ANY($1::uuid[]) GROUP BY 1", [subjectIds]);
