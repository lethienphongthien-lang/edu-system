import { logout } from "@/actions/auth";
import { AppShell, type NavItem } from "@/components/AppShell";
import { Footer, Navbar } from "@/components/Shell";
import { getViewer } from "@/lib/auth";

const STUDENT: NavItem[] = [
  { href: "/hoc", label: "Học tập", icon: "learn", exact: true }, { href: "/hoc/thi-thu", label: "Thi thử", icon: "exam" }, { href: "/hoc/ket-qua", label: "Kết quả", icon: "result" },
];
const TEACHER: NavItem[] = [
  { href: "/gv", label: "Tổng quan", icon: "home", exact: true }, { href: "/gv/mon", label: "Môn học", icon: "subject" },
  { href: "/gv/lop", label: "Lớp học", icon: "klass" }, { href: "/gv/nang-cap", label: "Gói dịch vụ", icon: "plan" },
];

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (v) {
    const student = v.kind === "student";
    return <AppShell items={student ? STUDENT : TEACHER} name={v.name} role={student ? "Học sinh" : "Giáo viên"} home={student ? "/hoc" : "/gv"} logout={logout}>{children}</AppShell>;
  }
  return (
    <>
      <Navbar viewer={null} logoutAction={logout} />
      <div className="main-wrapper">{children}</div>
      <Footer />
    </>
  );
}
