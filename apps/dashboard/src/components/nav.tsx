"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Toàn bộ chức năng nằm thẳng trên thanh. Tên rút gọn cho vừa một hàng; tên đầy đủ hiện ở tiêu đề trang và khi rê chuột. */
export const NAV = [
  { href: "/", label: "Tổng quan" },
  { href: "/canh-bao", label: "Cảnh báo" },
  { href: "/hoc-sinh", label: "Học sinh" },
  { href: "/lop-hoc", label: "Lớp học" },
  { href: "/giao-vien", label: "Giáo viên" },
  { href: "/thoi-khoa-bieu", label: "Thời khóa biểu" },
  { href: "/so-dau-bai", label: "Sổ đầu bài" },
  { href: "/chuyen-can", label: "Chuyên cần" },
  { href: "/hoc-luc", label: "Học lực" },
  { href: "/thi-cu", label: "Lịch thi" },
  { href: "/thi-dua", label: "Thi đua", title: "Thi đua và nề nếp" },
  { href: "/thu-vien", label: "Thư viện" },
  { href: "/doan", label: "Đoàn", title: "Đoàn thanh niên" },
  { href: "/he-thong", label: "Hệ thống" },
] as const;

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]); // chuyển trang thì đóng bảng tab (màn hình hẹp)
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open]);
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const current = NAV.find((n) => on(n.href));
  return (
    <>
      <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
        <span className="lbl">{current?.label ?? "Menu"}</span>
      </button>
      {open ? <div className="nav-backdrop" onClick={() => setOpen(false)} aria-hidden /> : null}
      <nav id="main-nav" className={`nav${open ? " open" : ""}`} aria-label="Chức năng">
        <div className="nav-head"><b>Chức năng</b><button type="button" aria-label="Đóng menu" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
        {NAV.map((n) => {
          const active = on(n.href);
          return <Link key={n.href} href={n.href} title={"title" in n ? n.title : undefined} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>{n.label}</Link>;
        })}
      </nav>
    </>
  );
}
