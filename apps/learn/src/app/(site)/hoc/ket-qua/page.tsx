import Link from "next/link";
import { Page } from "@/components/Page";
import { Empty, Tabs } from "@/components/ui";
import { rows } from "@/lib/db";
import { settleExpiredExams } from "@/lib/exam-session";
import { formatDate, formatScore } from "@/lib/format";
import { levelOf } from "@/lib/grading";
import { studentSubject } from "@/lib/student-subject";

const tabs: [string, string, string][] = [
  ["tat-ca", "Tất cả", "/hoc/ket-qua"], ["luyen", "Luyện tập", "/hoc/ket-qua?loai=luyen"],
  ["thi", "Thi thử", "/hoc/ket-qua?loai=thi"], ["viet", "Bài viết", "/hoc/ket-qua?loai=viet"],
];

export default async function Results({ searchParams }: { searchParams: Promise<{ loai?: string; trang?: string }> }) {
  const [{ st, subject }, filters] = await Promise.all([studentSubject(), searchParams]);
  const type = tabs.find(([key]) => key === filters.loai)?.[0] ?? "tat-ca";
  const page = Math.max(1, Math.min(10_000, Math.floor(Number(filters.trang) || 1)));
  await settleExpiredExams({ studentId: st.id });
  const list = await rows<{
    id: string; title: string; mode: string; correct: number | null; total: number; score: string | null; scale: string | null;
    level: string | null; can_review: boolean; submitted_at: Date;
  }>(`
    SELECT * FROM (
      SELECT id,title,mode,correct,total,score,detail->>'scale' AS scale,detail->>'level' AS level,
        detail IS NOT NULL AS can_review,created_at AS submitted_at
      FROM learn.attempt WHERE student_id=$1 AND ($2='tat-ca' OR ($2='luyen' AND mode='quiz') OR ($2='thi' AND mode='exam'))
      UNION ALL
      SELECT id,title,'writing',NULL,word_count,score,scale::text,NULL,true,submitted_at
      FROM learn.writing_submission WHERE student_id=$1 AND $2 IN ('tat-ca','viet')
    ) items ORDER BY submitted_at DESC,id LIMIT 31 OFFSET $3`, [st.id, type, (page - 1) * 30]);
  const href = (p: number) => `?loai=${type}&trang=${p}`;

  return (
    <Page title="Kết quả của tôi" sub={subject.name} back={["Học tập", "/hoc"]}>
      <Tabs items={tabs} active={type} />
      {!list.length ? <Empty title="Chưa có kết quả" action={<Link className="vx-btn" href="/hoc">Vào trang học tập</Link>} />
        : <div className="vx-card vx-table-scroll"><table className="vx-table learn-result-table"><thead><tr><th>Bài làm</th><th>Thời gian</th><th>Số câu đúng / số từ</th><th>Điểm</th><th><span className="sr-only">Chi tiết</span></th></tr></thead><tbody>
          {list.slice(0, 30).map((a) => {
            const label = a.mode === "writing" ? "Bài viết" : a.mode === "exam" ? "Thi thử" : "Luyện tập";
            return <tr key={a.id}>
              <td className="learn-result-title"><strong>{a.title}</strong><div className="vx-muted vx-sm">{label}</div></td>
              <td className="learn-result-date">{formatDate(a.submitted_at)}</td>
              <td className="learn-result-count">{a.mode === "writing" ? `${a.total} từ` : `${a.correct}/${a.total} câu`}</td>
              <td className="learn-result-score"><small className="learn-mobile-label">Điểm</small>{a.score === null ? <span className="vx-muted">Chờ chấm</span> : <><b>{formatScore(Number(a.score))}{a.scale ? ` / ${formatScore(Number(a.scale))}` : ""}</b>{a.mode !== "writing" && <div className="vx-sm vx-muted">{a.level ?? levelOf(Number(a.score), subject.grading)}</div>}</>}</td>
              <td className="learn-result-detail">{a.can_review && <Link className="vx-btn ghost sm" href={a.mode === "writing" ? `/hoc/bai-viet/${a.id}` : `/hoc/ket-qua/${a.id}`}>Xem chi tiết</Link>}</td>
            </tr>;
          })}
        </tbody></table></div>}
      {(page > 1 || list.length > 30) && <nav className="vx-row justify-center" aria-label="Phân trang">{page > 1 && <Link href={href(page - 1)} className="vx-btn ghost sm">Trang trước</Link>}<span>Trang {page}</span>{list.length > 30 && <Link href={href(page + 1)} className="vx-btn ghost sm">Trang sau</Link>}</nav>}
    </Page>
  );
}
