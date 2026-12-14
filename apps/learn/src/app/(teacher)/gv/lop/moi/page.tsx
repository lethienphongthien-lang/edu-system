import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateClassForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireTeacher } from "@/lib/auth";
import { rows } from "@/lib/db";
import { planInfo } from "@/lib/quota";

export const dynamic = "force-dynamic";

export default async function NewClass({ searchParams }: { searchParams: Promise<{ mon?: string }> }) {
  const t = await requireTeacher();
  const [q, p, subjects] = await Promise.all([searchParams, planInfo(t.id), rows<{ id: string; name: string }>("SELECT id, name FROM learn.subject WHERE teacher_id=$1 ORDER BY name", [t.id])]);
  if (p.usage.classes >= p.limits.classes) redirect("/gv/nang-cap?vuot=lop");
  return (
    <div className="ui-narrow">
      <PageHeader crumbs={[["Lớp học", "/gv/lop"], ["Tạo lớp"]]} title="Tạo lớp học" sub="Sau khi tạo, bạn sẽ nhận mã QR để học sinh tham gia." />
      {subjects.length === 0 ? <div className="vx-card">Bạn cần có ít nhất một môn học. <Link href="/gv/mon/moi">Tạo môn học</Link></div> : <CreateClassForm subjects={subjects} defaultSubject={q.mon} />}
    </div>
  );
}
