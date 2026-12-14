import { notFound } from "next/navigation";
import { Page } from "@/components/Page";
import { requireStudent } from "@/lib/auth";
import { one } from "@/lib/db";
import { formatDate, formatScore } from "@/lib/format";

export default async function WritingResult({ params }: { params: Promise<{ wid: string }> }) {
  const { wid } = await params;
  const st = await requireStudent();
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(wid)) notFound();
  const w = await one<{ title: string; prompt: string; body: string; score: string | null; scale: string; feedback: string | null; word_count: number; submitted_at: Date }>(
    "SELECT title,prompt,body,score,scale,feedback,word_count,submitted_at FROM learn.writing_submission WHERE id=$1 AND student_id=$2", [wid, st.id]);
  if (!w) notFound();

  return (
    <Page title={w.title} sub={`${w.word_count} từ · Nộp lúc ${formatDate(w.submitted_at)}`} back={["Kết quả", "/hoc/ket-qua?loai=viet"]}>
      <div className="vx-card">
        <h2>Nhận xét của giáo viên</h2>
        {w.score === null ? <p className="vx-muted">Đang chờ chấm.</p> : <><p className="vx-big">{formatScore(Number(w.score))}/{formatScore(Number(w.scale))}</p><p className="learn-preserve">{w.feedback}</p></>}
      </div>
      <div className="vx-card"><h2>Đề bài</h2><p className="learn-preserve">{w.prompt}</p></div>
      <div className="vx-card"><h2>Bài viết đã nộp</h2><p className="learn-preserve">{w.body}</p></div>
    </Page>
  );
}
