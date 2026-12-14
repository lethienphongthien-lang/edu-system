import Link from "next/link";
import { Empty, Flash, PageHeader } from "@/components/ui";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { planInfo } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function Subjects({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const t = await requireTeacher();
  const [q, plan, list] = await Promise.all([searchParams, planInfo(t.id),
    rows<{ id: string; name: string; tagline: string; color: string; modules: number; classes: number }>(
      `SELECT s.id, s.name, s.tagline, s.color, (SELECT count(*)::int FROM learn.module m WHERE m.subject_id=s.id) AS modules, (SELECT count(*)::int FROM learn.class c WHERE c.subject_id=s.id) AS classes
       FROM learn.subject s WHERE s.teacher_id=$1 ORDER BY s.created_at DESC`, [t.id])]);
  const full = plan.usage.subjects >= plan.limits.subjects;
  return (
    <>
      <PageHeader title="Môn học" sub={`${plan.usage.subjects}/${plan.limits.subjects} môn`}
        actions={full ? <Link className="vx-btn ghost" href="/gv/nang-cap">Nâng cấp để tạo thêm</Link> : <Link className="vx-btn" href="/gv/mon/moi">+ Tạo môn học</Link>} />
      <Flash ok={q.ok} />
      {list.length === 0 ? <Empty title="Bạn chưa có môn học nào" action={<Link className="vx-btn" href="/gv/mon/moi">Tạo môn học đầu tiên</Link>}>Môn học chứa bài trắc nghiệm, đề viết, đề nói và flashcard để lớp của bạn làm.</Empty> : (
        <div className="vx-grid">
          {list.map((s) => (
            <Link key={s.id} href={`/gv/mon/${s.id}`} className="vx-tile" style={{ "--c": s.color } as React.CSSProperties}>
              <h3>{s.name}</h3><p>{s.tagline || "Chưa có giới thiệu"}</p><p style={{ marginTop: ".5rem" }}>{s.modules} mô-đun · {s.classes} lớp</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
