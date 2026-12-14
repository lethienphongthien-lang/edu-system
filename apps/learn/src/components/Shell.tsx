"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { GraduationCap, Menu, Moon, Sun, X } from "lucide-react";

type NavViewer = { kind: "teacher" | "student"; name: string } | null;

const themeEvent = "learn:theme";
const subscribe = (change: () => void) => {
  window.addEventListener(themeEvent, change);
  return () => window.removeEventListener(themeEvent, change);
};

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark", () => false);
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("edu:theme", theme); } catch {}
    window.dispatchEvent(new Event(themeEvent));
  }
  return <button className="learn-icon" type="button" onClick={toggle} aria-label={dark ? "Bật giao diện sáng" : "Bật giao diện tối"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}

export function Brand({ href = "/" }: { href?: string }) {
  return <Link className="learn-brand" href={href}><span><GraduationCap size={23} aria-hidden /></span>Edu Learn</Link>;
}

export function Navbar({ viewer, logoutAction }: { viewer: NavViewer; logoutAction: () => Promise<void> }) {
  const path = usePathname();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === path;
  const links = !viewer ? [["Giáo viên", "/dang-nhap"], ["Học sinh", "/hoc-sinh"], ["Đăng ký", "/dang-ky"]]
    : viewer.kind === "teacher" ? [["Tổng quan", "/gv"], ["Môn học", "/gv/mon"], ["Lớp học", "/gv/lop"]]
    : [["Học tập", "/hoc"], ["Thi thử", "/hoc/thi-thu"], ["Kết quả", "/hoc/ket-qua"]];
  return (
    <header className="learn-navbar">
      <div className="learn-navbar-inner">
        <Brand href={viewer?.kind === "student" ? "/hoc" : viewer ? "/gv" : "/"} />
        <nav className={`learn-links ${open ? "is-open" : ""}`} aria-label="Điều hướng chính" id="main-links">
          {links.map(([label, href]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setMenuPath(null)}>{label}</Link>)}
          {viewer && <form action={logoutAction} className="learn-user"><span>{viewer.name}</span><button className="vx-btn ghost sm">Đăng xuất</button></form>}
        </nav>
        <ThemeToggle />
        <button className="learn-icon learn-menu" type="button" aria-expanded={open} aria-controls="main-links" aria-label={open ? "Đóng menu" : "Mở menu"} onClick={() => setMenuPath(open ? null : path)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>
  );
}

export function Footer() {
  return <footer className="learn-footer">© {new Date().getFullYear()} Edu Learn</footer>;
}
