import { logout } from "@/actions/auth";
import { TeacherNav } from "@/components/TeacherNav";
import { requireTeacher } from "@/lib/auth";
import { planInfo } from "@/lib/quota";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const t = await requireTeacher();
  const p = await planInfo(t.id);
  const pro = !!p.proUntil && p.proUntil > new Date();
  return (
    <div className="tsh">
      <TeacherNav name={t.name} logout={logout}
        plan={pro ? `Gói Pro · đến ${p.proUntil!.toLocaleDateString("vi-VN")}` : "Gói miễn phí"}
        usage={`${p.usage.subjects}/${p.limits.subjects} môn · ${p.usage.classes}/${p.limits.classes} lớp · ${p.usage.students}/${p.limits.students} HS`} />
      <main className="tsh-main">{children}</main>
    </div>
  );
}
