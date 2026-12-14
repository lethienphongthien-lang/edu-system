import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { formatDate, formatScore } from "@/lib/format";
import { planInfo } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const t = await requireTeacher();
  const [plan, week, recent, firstClass] = await Promise.all([
    planInfo(t.id),
    rows<{ n: number }>("SELECT count(*)::int AS n FROM learn.attempt a JOIN learn.student s ON s.id=a.student_id JOIN learn.class c ON c.id=s.class_id WHERE c.teacher_id=$1 AND a.created_at > now() - interval '7 days'", [t.id]),
    rows<{ student: string; klass: string; title: string; score: string; correct: number; total: number; created_at: Date }>(
      `SELECT s.full_name AS student, c.name AS klass, a.title, a.score, a.correct, a.total, a.created_at FROM learn.attempt a JOIN learn.student s ON s.id=a.student_id JOIN learn.class c ON c.id=s.class_id
       WHERE c.teacher_id=$1 ORDER BY a.created_at DESC LIMIT 8`, [t.id]),
    rows<{ id: string }>("SELECT id FROM learn.class WHERE teacher_id=$1 ORDER BY created_at LIMIT 1", [t.id]),
  ]);
  const u = plan.usage;
  const steps = [
    { done: u.subjects > 0, label: "Tạo môn học và thêm nội dung", href: "/gv/mon/moi", cta: "Tạo môn" },
    { done: u.classes > 0, label: "Tạo lớp cho môn đó", href: "/gv/lop/moi", cta: "Tạo lớp" },
    { done: u.students > 0, label: "Mời học sinh: quét QR hoặc cấp tài khoản", href: firstClass[0] ? `/gv/lop/${firstClass[0].id}/moi` : "/gv/lop", cta: "Mời học sinh" },
  ];
  return (
    <>
      <PageHeader title={`Xin chào ${t.name}`} home actions={<><Link className="vx-btn ghost" href="/gv/mon/moi">Tạo môn</Link><Link className="vx-btn" href="/gv/lop/moi">Tạo lớp</Link></>} />
      <div className="ui-stats">
        <div className="ui-stat"><b>{u.subjects}</b>Môn học</div>
        <div className="ui-stat"><b>{u.classes}</b>Lớp học</div>
        <div className="ui-stat"><b>{u.students}</b>Học sinh</div>
        <div className="ui-stat"><b>{week[0].n}</b>Bài làm 7 ngày qua</div>
      </div>
      {steps.some((s) => !s.done) && (
        <>
          <h2 className="ui-section">Bắt đầu nhanh</h2>
          <div className="ui-list">
            {steps.map((s, i) => (
              <div key={s.label} className="ui-row">
                <span aria-hidden style={{ fontSize: "1.3rem" }}>{s.done ? "✅" : `${i + 1}.`}</span>
                <span className="grow" style={s.done ? { opacity: 0.6, textDecoration: "line-through" } : undefined}>{s.label}</span>
                {!s.done && <Link className="vx-btn sm" href={s.href}>{s.cta}</Link>}
              </div>
            ))}
          </div>
        </>
      )}
      <h2 className="ui-section">Bài làm gần đây</h2>
      {recent.length === 0 ? <div className="vx-card vx-muted">Chưa có học sinh nào làm bài.</div> : (
        <div className="vx-card" style={{ overflowX: "auto" }}><table className="vx-table"><tbody>
          {recent.map((r, i) => <tr key={i}><td>{r.student}<div className="vx-sm vx-muted">{r.klass}</div></td><td>{r.title}</td><td>{r.correct}/{r.total}</td><td><b>{formatScore(Number(r.score))}</b></td><td className="vx-sm vx-muted">{formatDate(r.created_at)}</td></tr>)}
        </tbody></table></div>
      )}
    </>
  );
}
