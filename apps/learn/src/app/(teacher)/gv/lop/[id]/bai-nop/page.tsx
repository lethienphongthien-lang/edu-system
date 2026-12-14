import Link from "next/link";
import { Empty } from "@/components/ui";
import { rows } from "@/lib/db";
import { formatDate, formatScore } from "@/lib/format";
import { getClass } from "@/lib/owned";
import { ClassHead } from "../ClassHead";

export default async function ClassWork({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string; loc?: string; trang?: string }> }) {
  const [{ id }, filters] = await Promise.all([params, searchParams]);
  const { cls } = await getClass(id);
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 100) : "";
  const status = filters.loc === "cho" || filters.loc === "da" ? filters.loc : "";
  const page = Math.max(1, Math.min(10_000, Math.floor(Number(filters.trang) || 1)));
  const list = await rows<{ id: string; title: string; student: string; word_count: number; submitted_at: Date; score: string | null; scale: string }>(
    `SELECT w.id,w.title,w.word_count,w.submitted_at,w.score,w.scale,s.full_name AS student
     FROM learn.writing_submission w JOIN learn.student s ON s.id=w.student_id
     WHERE s.class_id=$1 AND (strpos(lower(s.full_name),lower($2))>0 OR strpos(lower(w.title),lower($2))>0)
       AND ($3='' OR ($3='cho' AND w.score IS NULL) OR ($3='da' AND w.score IS NOT NULL))
     ORDER BY w.submitted_at DESC,w.id LIMIT 31 OFFSET $4`, [id, search, status, (page - 1) * 30]);
  const href = (p: number) => `?q=${encodeURIComponent(search)}&loc=${status}&trang=${p}`;
  return (
    <>
      <ClassHead id={id} name={cls.name} subject={cls.subject} code={cls.join_code} active="bai-nop" />
      <form className="vx-card learn-filters">
        <label><span className="vx-sm">Tìm học sinh hoặc đề viết</span><input name="q" className="vx-input" defaultValue={search} maxLength={100} type="search" /></label>
        <label><span className="vx-sm">Trạng thái</span><select name="loc" className="vx-select" defaultValue={status}><option value="">Tất cả</option><option value="cho">Chờ chấm</option><option value="da">Đã chấm</option></select></label>
        <button className="vx-btn" type="submit">Lọc bài nộp</button>
      </form>
      {!list.length ? <Empty title="Không có bài viết phù hợp" /> : (
        <div className="vx-card vx-table-scroll"><table className="vx-table">
          <thead><tr><th>Học sinh</th><th>Bài viết</th><th>Thời gian nộp</th><th>Điểm</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
          <tbody>{list.slice(0, 30).map((w) => <tr key={w.id}><td>{w.student}</td><td><strong>{w.title}</strong><br /><small className="vx-muted">{w.word_count} từ</small></td><td>{formatDate(w.submitted_at)}</td><td>{w.score === null ? "Chờ chấm" : `${formatScore(Number(w.score))}/${formatScore(Number(w.scale))}`}</td><td><Link className="vx-btn ghost sm" href={`/gv/lop/${id}/bai-nop/${w.id}`}>{w.score === null ? "Chấm bài" : "Xem bài"}</Link></td></tr>)}</tbody>
        </table></div>
      )}
      {(page > 1 || list.length > 30) && <nav className="vx-row justify-center" aria-label="Phân trang">{page > 1 && <Link href={href(page - 1)} className="vx-btn ghost sm">Trang trước</Link>}<span>Trang {page}</span>{list.length > 30 && <Link href={href(page + 1)} className="vx-btn ghost sm">Trang sau</Link>}</nav>}
    </>
  );
}
