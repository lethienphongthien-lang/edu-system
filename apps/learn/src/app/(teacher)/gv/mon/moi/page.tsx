import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CreateSubjectForm } from "@/components/forms";
import { requireTeacher } from "@/lib/auth";
import { planInfo } from "@/lib/quota";
import { TEMPLATES } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function NewSubject() {
  const t = await requireTeacher();
  const p = await planInfo(t.id);
  if (p.usage.subjects >= p.limits.subjects) redirect("/gv/nang-cap?vuot=mon");
  return (
    <div className="ui-narrow">
      <PageHeader crumbs={[["Môn học", "/gv/mon"], ["Tạo môn mới"]]} title="Tạo môn học" sub="Đặt tên và chọn điểm bắt đầu. Bạn có thể sửa mọi thứ sau." />
      <CreateSubjectForm templates={TEMPLATES.map(({ key, label, desc, emoji }) => ({ key, label, desc, emoji }))} />
    </div>
  );
}
