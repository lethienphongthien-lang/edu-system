"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CreditCard, LayoutDashboard, Users } from "lucide-react";

import { Brand, ThemeToggle } from "./Shell";

const ITEMS = [
  ["/gv", "Tổng quan", LayoutDashboard, true], ["/gv/mon", "Môn học", BookOpen, false],
  ["/gv/lop", "Lớp học", Users, false], ["/gv/nang-cap", "Gói dịch vụ", CreditCard, false],
] as const;

export function TeacherNav({ name, plan, usage, logout }: { name: string; plan: string; usage: string; logout: () => Promise<void> }) {
  const path = usePathname();
  return (
    <aside className="tsh-side">
      <Brand href="/gv" />
      <nav className="tsh-nav" aria-label="Điều hướng chính">
        {ITEMS.map(([href, label, Icon, exact]) => {
          const on = exact ? path === href : path === href || path.startsWith(href + "/");
          return <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon size={18} /> {label}</Link>;
        })}
      </nav>
      <div className="tsh-foot">
        <div className="vx-card" style={{ padding: ".7rem", margin: 0 }}>
          <b className="vx-sm">{plan}</b><div className="vx-sm vx-muted">{usage}</div>
        </div>
        <div className="vx-row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
          <span className="vx-sm" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
          <ThemeToggle />
        </div>
        <form action={logout}><button type="submit" className="vx-btn ghost sm" style={{ width: "100%", justifyContent: "center" }}>Đăng xuất</button></form>
      </div>
    </aside>
  );
}
