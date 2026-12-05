"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/", label: "Tổng quan" },
  { href: "/canh-bao", label: "Cảnh báo" },
  { href: "/hoc-sinh", label: "Học sinh" },
  { href: "/lop-hoc", label: "Lớp học" },
  { href: "/giao-vien", label: "Giáo viên" },
  { href: "/thoi-khoa-bieu", label: "Thời khóa biểu" },
  { href: "/chuyen-can", label: "Chuyên cần" },
  { href: "/hoc-luc", label: "Học lực" },
  { href: "/thi-cu", label: "Lịch thi" },
  { href: "/thi-dua", label: "Thi đua & nề nếp" },
  { href: "/thu-vien", label: "Thư viện" },
  { href: "/doan", label: "Đoàn thanh niên" },
  { href: "/he-thong", label: "Hệ thống" },
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Chức năng">
      {NAV.map((n) => {
        const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
        return <Link key={n.href} href={n.href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>{n.label}</Link>;
      })}
    </nav>
  );
}
