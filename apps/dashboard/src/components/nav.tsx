"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dropdown } from "./dropdown";

type Item = { href: string; label: string };
/** Tab chính nằm thẳng trên thanh; các tab ít dùng gom vào nút "Thêm". Màn hình hẹp hiện đủ tất cả. */
export const PRIMARY: Item[] = [
  { href: "/", label: "Tổng quan" },
  { href: "/canh-bao", label: "Cảnh báo" },
  { href: "/hoc-sinh", label: "Học sinh" },
  { href: "/lop-hoc", label: "Lớp học" },
  { href: "/giao-vien", label: "Giáo viên" },
  { href: "/thoi-khoa-bieu", label: "Thời khóa biểu" },
  { href: "/chuyen-can", label: "Chuyên cần" },
  { href: "/hoc-luc", label: "Học lực" },
  { href: "/thi-cu", label: "Lịch thi" },
];
export const MORE: Item[] = [
  { href: "/thi-dua", label: "Thi đua & nề nếp" },
  { href: "/thu-vien", label: "Thư viện" },
  { href: "/doan", label: "Đoàn thanh niên" },
  { href: "/he-thong", label: "Hệ thống" },
];

export function Nav() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const link = (n: Item) => <Link key={n.href} href={n.href} className={on(n.href) ? "active" : undefined} aria-current={on(n.href) ? "page" : undefined}>{n.label}</Link>;
  const moreActive = MORE.some((n) => on(n.href));
  return (
    <nav className="nav" aria-label="Chức năng">
      <div className="nav-wide">
        {PRIMARY.map(link)}
        <Dropdown label="Thêm chức năng" align="left" className="dd-more" btnClassName={moreActive ? "tab active" : "tab"} trigger={<>{moreActive ? MORE.find((n) => on(n.href))!.label : "Thêm"}</>}>
          {MORE.map((n) => <Link key={n.href} href={n.href} role="menuitem" className={`dd-item${on(n.href) ? " current" : ""}`}><span><b>{n.label}</b></span></Link>)}
        </Dropdown>
      </div>
      <div className="nav-narrow">{[...PRIMARY, ...MORE].map(link)}</div>
    </nav>
  );
}
