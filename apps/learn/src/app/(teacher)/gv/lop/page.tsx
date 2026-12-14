import Link from "next/link";
import { Empty, Flash, PageHeader } from "@/components/ui";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { planInfo } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function Classes({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const t = await requireTeacher();
  const [q, plan, classes] = await Promise.all([searchParams, planInfo(t.id),
    rows<{ id: string; name: string; join_code: string; subject: string; students: number; join_open: boolean }>(
      `SELECT c.id, c.name, c.join_code, c.join_open, s.name AS subject, (SELECT count(*)::int FROM learn.student x WHERE x.class_id=c.id) AS students
       FROM learn.class c JOIN learn.subject s ON s.id=c.subject_id WHERE c.teacher_id=$1 ORDER BY c.created_at DESC`, [t.id])]);
  const full = plan.usage.classes >= plan.limits.classes;
  return (
    <>
      <PageHeader title="Lớp học" sub={`${plan.usage.classes}/${plan.limits.classes} lớp · ${plan.usage.students}/${plan.limits.students} học sinh`}
        actions={full ? <Link className="vx-btn ghost" href="/gv/nang-cap">Nâng cấp để tạo thêm</Link> : <Link className="vx-btn" href="/gv/lop/moi">+ Tạo lớp</Link>} />
      <Flash ok={q.ok} />
      {classes.length === 0 ? <Empty title="Bạn chưa có lớp nào" action={<Link className="vx-btn" href="/gv/lop/moi">Tạo lớp đầu tiên</Link>}>Mỗi lớp làm bài của một môn học. Học sinh vào lớp bằng mã QR hoặc tài khoản bạn cấp.</Empty> : (
        <div className="ui-list">
          {classes.map((c) => (
            <Link key={c.id} href={`/gv/lop/${c.id}`} className="ui-row" style={{ color: "inherit" }}>
              <span className="grow"><b>{c.name}</b><span className="vx-sm vx-muted">{c.subject}</span></span>
              <span className="vx-muted">{c.students} học sinh</span>
              <span className="vx-tag">{c.join_open ? `Mã ${c.join_code}` : "Đã đóng"}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
