import { notFound } from "next/navigation";
import { reviewWriting } from "@/actions/writing";
import { ReviewForm } from "@/components/review-form";
import { PageHeader } from "@/components/ui";
import { one } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getClass } from "@/lib/owned";

export default async function GradeWriting({ params }: { params: Promise<{ id: string; wid: string }> }) {
  const { id, wid } = await params;
  const { cls } = await getClass(id);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(wid)) notFound();
  const w = await one<{ title: string; prompt: string; body: string; student: string; word_count: number; submitted_at: Date; score: string | null; feedback: string | null; scale: string }>(
    `SELECT w.*, s.full_name AS student FROM learn.writing_submission w JOIN learn.student s ON s.id=w.student_id
     WHERE w.id=$1 AND s.class_id=$2`, [wid, id]);
  if (!w) notFound();
  return (
    <>
      <PageHeader title={w.title} sub={`${w.student} · ${w.word_count} từ · ${formatDate(w.submitted_at)}`}
        crumbs={[["Lớp học", "/gv/lop"], [cls.name, `/gv/lop/${id}`], ["Bài nộp", `/gv/lop/${id}/bai-nop`], ["Chấm bài"]]} />
      <div className="learn-exam-layout">
        <article className="vx-card">
          <h2>Đề bài</h2><p className="learn-preserve">{w.prompt}</p>
          <h2 className="ui-section">Bài viết</h2><p className="learn-preserve">{w.body}</p>
        </article>
        <ReviewForm score={w.score} feedback={w.feedback} scale={Number(w.scale)} save={reviewWriting.bind(null, id, wid)} />
      </div>
    </>
  );
}
