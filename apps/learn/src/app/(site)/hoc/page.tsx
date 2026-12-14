import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, Layers3, Mic, PenLine, Search, Timer } from "lucide-react";
import type { Module } from "@/content/types";
import { Page } from "@/components/Page";
import { Empty } from "@/components/ui";
import { examParts } from "@/lib/assessment";
import { one } from "@/lib/db";
import { activeExam, settleExpiredExams } from "@/lib/exam-session";
import { formatScore, searchKey } from "@/lib/format";
import { studentSubject } from "@/lib/student-subject";

const kinds = [
  ["quiz", "Trắc nghiệm", BookOpen], ["writing", "Viết", PenLine], ["speaking", "Nói", Mic], ["flashcards", "Flashcard", Layers3],
] as const;

function moduleSize(m: Module) {
  if (m.kind === "quiz") return `${m.sets.length} đề · ${m.sets.reduce((n, set) => n + set.questions.length, 0)} câu`;
  if (m.kind === "flashcards") return `${m.cards.length} thẻ`;
  return `${m.tasks.length} đề`;
}

export default async function StudentHome({ searchParams }: { searchParams: Promise<{ q?: string; loai?: string }> }) {
  const [{ st, subject }, filters] = await Promise.all([studentSubject(), searchParams]);
  await settleExpiredExams({ studentId: st.id });
  const [ongoing, progress] = await Promise.all([
    activeExam(st.id),
    one<{ attempts: number; exams: number; essays: number; pending: number; best: string | null }>(`
      SELECT a.*, w.* FROM
        (SELECT count(*)::int AS attempts, count(*) FILTER (WHERE mode='exam')::int AS exams,
          max(score) FILTER (WHERE mode='exam') AS best FROM learn.attempt WHERE student_id=$1) a,
        (SELECT count(*)::int AS essays, count(*) FILTER (WHERE score IS NULL)::int AS pending
          FROM learn.writing_submission WHERE student_id=$1) w`, [st.id]),
  ]);
  const parts = examParts(subject);
  const search = typeof filters.q === "string" ? filters.q.trim().slice(0, 100) : "";
  const type = kinds.find(([kind]) => kind === filters.loai)?.[0] ?? "";
  const matching = subject.modules.filter((m) => (!type || m.kind === type) && searchKey(`${m.title} ${m.desc}`).includes(searchKey(search)));

  return (
    <Page title={subject.name} sub={`${st.name} · ${st.className}`} current="Học tập">
      <div className="ui-stats">
        <div className="ui-stat"><b>{subject.modules.length}</b>Mô-đun học tập</div>
        <Link href="/hoc/ket-qua?loai=luyen" className="ui-stat"><b>{(progress?.attempts ?? 0) - (progress?.exams ?? 0)}</b>Bài luyện đã nộp</Link>
        <Link href="/hoc/ket-qua?loai=thi" className="ui-stat"><b>{progress?.exams ?? 0}</b>Lượt thi thử</Link>
        <Link href="/hoc/ket-qua?loai=viet" className="ui-stat"><b>{progress?.essays ?? 0}</b>Bài viết đã nộp{progress?.pending ? <small className="block vx-muted">{progress.pending} đang chờ chấm</small> : null}</Link>
      </div>
      <div className="learn-student-actions">
        {(ongoing || subject.exam && parts.length > 0) && (
          <Link className="vx-tile learn-action-tile" href="/hoc/thi-thu">
            <span className="learn-tile-icon"><Timer size={22} /></span>
            <div><h3>{ongoing ? "Tiếp tục lượt thi" : "Phòng thi thử"}</h3>
              <p>{ongoing ? "Mở lại lượt thi và tiếp tục từ các đáp án đã lưu." : `${subject.exam?.minutes} phút · ${parts.reduce((n, p) => n + p.sets.reduce((total, s) => total + s.questions.length, 0), 0)} câu hỏi`}</p></div>
            <ArrowRight size={18} />
          </Link>
        )}
        <Link className="vx-tile learn-action-tile" href="/hoc/ket-qua">
          <span className="learn-tile-icon"><ClipboardCheck size={22} /></span>
          <div><h3>Kết quả của tôi</h3><p>{progress?.best != null ? `Điểm thi thử cao nhất: ${formatScore(Number(progress.best))}` : "Xem bài đã nộp, đáp án và nhận xét."}</p></div>
          <ArrowRight size={18} />
        </Link>
      </div>
      <h2 className="ui-section">Nội dung học tập</h2>
      {!subject.modules.length ? <Empty title="Giáo viên chưa mở nội dung học tập" /> : (
        <>
          <form className="vx-card learn-filters">
            <label><span className="vx-sm">Tên hoặc chủ đề mô-đun</span><input type="search" className="vx-input" name="q" maxLength={100} defaultValue={search} /></label>
            <label><span className="vx-sm">Loại nội dung</span><select className="vx-select" name="loai" defaultValue={type}><option value="">Tất cả nội dung</option>{kinds.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <button type="submit" className="vx-btn"><Search size={16} /> Tìm bài</button>
          </form>
          {matching.length === 0 ? <Empty title="Không tìm thấy mô-đun phù hợp" action={<Link className="vx-btn ghost" href="/hoc">Xoá bộ lọc</Link>} />
            : <div className="vx-grid">{matching.map((m) => {
              const [, kind, Icon] = kinds.find(([key]) => key === m.kind)!;
              return <Link key={m.slug} className="vx-tile learn-module" href={`/hoc/${m.slug}`}>
                <div className="vx-row"><span className="learn-tile-icon"><Icon size={20} /></span><span className="vx-tag">{kind}</span></div>
                <h3>{m.title}</h3>{m.desc && <p>{m.desc}</p>}<small className="vx-muted">{moduleSize(m)} <ArrowRight size={14} /></small>
              </Link>;
            })}</div>}
        </>
      )}
    </Page>
  );
}
