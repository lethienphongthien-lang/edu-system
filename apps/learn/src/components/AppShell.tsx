"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, ClipboardList, CreditCard, GraduationCap, LayoutDashboard, LogOut, Timer, Users } from "lucide-react";
import { ThemeToggle } from "./Shell";

const ICONS = { home: LayoutDashboard, subject: BookOpen, klass: Users, plan: CreditCard, learn: GraduationCap, exam: Timer, result: ClipboardList };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

/** Khung giao diện lấy theo EduConnect: thanh bên (thu gọn ở màn hình vừa), thanh đầu trang có đường dẫn, thanh điều hướng dưới cho điện thoại. */
export function AppShell({ items, name, role, home, logout, side, children }: {
  items: NavItem[]; name: string; role: string; home: string; logout: () => Promise<void>; side?: React.ReactNode; children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const on = (it: NavItem) => (it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/"));
  return (
    <div className="min-h-screen">
      <aside className="no-print theme-sidebar fixed inset-y-0 left-0 z-30 hidden w-16 flex-col md:flex lg:w-60" style={{ color: "var(--sb-fg)" }}>
        <Link href={home} className="flex items-center gap-3 border-b sb-line px-4 py-4 hover:no-underline" style={{ color: "var(--sb-fg)" }}>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/20"><GraduationCap className="size-5" aria-hidden /></span>
          <span className="hidden min-w-0 leading-tight lg:block"><span className="block truncate text-[13px] font-semibold">Edu Learn</span><span className="block truncate text-xs sb-muted">Học và thi thử</span></span>
        </Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Điều hướng chính">
          {items.map((it) => {
            const Icon = ICONS[it.icon];
            return (
              <Link key={it.href} href={it.href} title={it.label} data-active={on(it)} aria-current={on(it) ? "page" : undefined} className="nav-item relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors">
                <Icon className="size-[18px] shrink-0" /><span className="hidden flex-1 truncate lg:inline">{it.label}</span>
              </Link>
            );
          })}
        </nav>
        {side && <div className="hidden border-t sb-line p-3 text-xs lg:block">{side}</div>}
        <div className="hidden truncate border-t sb-line p-3 text-xs sb-muted lg:block">{name} · {role}</div>
      </aside>

      <div className="flex min-h-screen flex-col md:pl-16 lg:pl-60">
        <header className="no-print app-header sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-3 md:px-6">
          {path !== home && <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push(home))} className="app-iconbtn" aria-label="Quay lại" title="Quay lại"><ArrowLeft className="size-4" /></button>}
          <nav className="flex min-w-0 flex-1 items-center gap-1 text-sm app-crumbs" aria-label="Đường dẫn">
            <Link href={home} className="hidden whitespace-nowrap hover:underline sm:inline">Trang chủ</Link>
            <span id="page-crumbs" className="contents" />
          </nav>
          <ThemeToggle />
          <span className="hidden items-center gap-2 sm:flex">
            <span className="app-avatar" aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
            <span className="max-w-32 truncate text-[13px] font-medium">{name}</span>
          </span>
          <form action={logout}><button type="submit" className="app-iconbtn" aria-label="Đăng xuất" title="Đăng xuất"><LogOut className="size-4" /></button></form>
        </header>
        <main className="relative w-full min-w-0 flex-1 p-4 pb-24 md:p-6 md:pb-6 lg:px-8">{children}</main>
      </div>

      <nav aria-label="Điều hướng nhanh" className="mobile-bottom-nav no-print app-bottom fixed inset-x-0 bottom-0 z-30 flex border-t md:hidden">
        {items.map((it) => {
          const Icon = ICONS[it.icon];
          return (
            <Link key={it.href} href={it.href} aria-current={on(it) ? "page" : undefined} data-on={on(it)} className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px]">
              <Icon className="size-[22px]" strokeWidth={on(it) ? 2.4 : 1.8} /><span className="max-w-full truncate px-0.5">{it.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
