import { logout } from "@/actions/auth";
import { AppShell, type NavItem } from "@/components/AppShell";
import { requireTeacher } from "@/lib/auth";
import { planInfo } from "@/lib/quota";

const ITEMS: NavItem[] = [
  { href: "/gv", label: "Tổng quan", icon: "home", exact: true }, { href: "/gv/mon", label: "Môn học", icon: "subject" },
  { href: "/gv/lop", label: "Lớp học", icon: "klass" }, { href: "/gv/nang-cap", label: "Gói dịch vụ", icon: "plan" },
];

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const t = await requireTeacher();
  const p = await planInfo(t.id);
  const pro = !!p.proUntil && p.proUntil > new Date();
  return (
    <AppShell items={ITEMS} name={t.name} role="Giáo viên" home="/gv" logout={logout}
      side={<><b>{pro ? `Gói Pro · đến ${p.proUntil!.toLocaleDateString("vi-VN")}` : "Gói miễn phí"}</b><div className="sb-muted">{p.usage.subjects}/{p.limits.subjects} môn · {p.usage.classes}/{p.limits.classes} lớp · {p.usage.students}/{p.limits.students} HS</div></>}>
      {children}
    </AppShell>
  );
}
