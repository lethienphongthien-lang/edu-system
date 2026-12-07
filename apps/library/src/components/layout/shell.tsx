"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Link2,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import type { Role } from "@/lib/auth";
import type { ExternalLinkItem } from "@/lib/school";
import { buildMobileNav, buildNav, ROLE_LABEL, titleOfSegment, type NavGroup } from "@/lib/nav";
import { ModeToggle } from "./mode-toggle";
import { logoutAction } from "@/app/actions";

function isItemActive(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/quy-che") {
    return path === "/quy-che";
  }
  return path === href || path.startsWith(href + "/");
}

function Brand({
  schoolName,
  logoUrl,
  compact = false,
}: {
  schoolName: string;
  logoUrl: string;
  compact?: boolean;
}) {
  const title = schoolName === "Thư viện" ? "Thư viện" : schoolName;
  const sub = schoolName === "Thư viện" ? "Edu System" : "Thư viện · Edu System";
  return (
    <Link
      href="/"
      className={clsx(
        "flex min-w-0 items-center gap-3 px-4 py-4",
        compact ? "border-b sb-line" : "flex-1",
      )}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full bg-white object-cover" />
      ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-white">
          <BookOpen className="size-5" />
        </span>
      )}
      <div className={clsx("min-w-0 leading-tight", compact && "hidden lg:block")}>
        <div className="truncate text-[13px] font-semibold">{title}</div>
        <div className="truncate text-xs sb-muted">{sub}</div>
      </div>
    </Link>
  );
}

function NavLinks({
  groups,
  path,
  onNavigate,
  compact,
}: {
  groups: NavGroup[];
  path: string;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  return (
    <>
      {groups.map((group, idx) => (
        <div key={idx} className="mb-1">
          {group.title && (
            <div
              className={clsx(
                "px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wider uppercase sb-muted",
                compact && "hidden lg:block",
              )}
            >
              {group.title}
            </div>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={item.label}
                data-active={isItemActive(path, item.href)}
                className="nav-item relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors"
              >
                <item.icon className="size-[18px] shrink-0" />
                <span className={clsx("flex-1 truncate", compact && "hidden lg:inline")}>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function Shell({
  role,
  userName,
  schoolName,
  logoUrl,
  showLocalAccounts,
  appLinks,
  children,
}: {
  role: Role;
  userName: string;
  schoolName: string;
  logoUrl: string;
  showLocalAccounts: boolean;
  appLinks: ExternalLinkItem[];
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const groups = buildNav(role, showLocalAccounts);
  const mobileItems = buildMobileNav(role);
  const roleLabel = ROLE_LABEL[role];

  const [drawerState, setDrawerState] = useState({ path, open: false });
  const drawer = drawerState.path === path && drawerState.open;
  const setDrawer = (open: boolean) => setDrawerState({ path, open });
  if (drawerState.path !== path) setDrawerState({ path, open: false });

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [linksMenuOpen, setLinksMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const linksMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerState({ path, open: false });
    };
    document.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onEsc);
    };
  }, [drawer, path]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) setUserMenuOpen(false);
      if (linksMenuRef.current && !linksMenuRef.current.contains(target)) setLinksMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const segs = path.split("/").filter(Boolean);
  const crumbs = segs.map((seg, i) => ({
    href: "/" + segs.slice(0, i + 1).join("/"),
    label: titleOfSegment(seg, role),
  }));

  return (
    <div className="min-h-screen">
      {/* Thanh bên desktop/tablet giống EduConnect */}
      <aside
        className="no-print theme-sidebar fixed inset-y-0 left-0 z-30 hidden w-16 flex-col md:flex lg:w-60"
        style={{ color: "var(--sb-fg)" }}
      >
        <Brand schoolName={schoolName} logoUrl={logoUrl} compact />
        <nav className="flex-1 overflow-y-auto p-3" aria-label="Điều hướng thư viện">
          <NavLinks groups={groups} path={path} compact />
        </nav>
        <div className="hidden truncate border-t sb-line p-3 text-xs sb-muted lg:block">
          {userName} · {roleLabel}
        </div>
      </aside>

      {/* Cột nội dung chính */}
      <div className="flex min-h-screen flex-col md:pl-16 lg:pl-60">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-white px-3 md:px-6">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            className="-ml-1 rounded-md p-2 hover:bg-slate-100 md:hidden"
            aria-label="Mở menu"
          >
            <Menu className="size-5" />
          </button>

          {path !== "/" && (
            <button
              type="button"
              onClick={() =>
                window.history.length > 1
                  ? router.back()
                  : router.push(crumbs.length > 1 ? crumbs[crumbs.length - 2].href : "/")
              }
              className="mr-1 grid size-8 shrink-0 place-items-center rounded-md border bg-white hover:bg-slate-100"
              aria-label="Quay lại"
              title="Quay lại"
            >
              <ArrowLeft className="size-4" />
            </button>
          )}

          <nav className="flex min-w-0 flex-1 items-center gap-1 text-sm text-slate-500" aria-label="Breadcrumb">
            <Link href="/" className="hidden whitespace-nowrap hover:text-orange-700 sm:inline">
              Trang chủ
            </Link>
            {crumbs.length === 0 && (
              <span className="truncate font-medium text-slate-900 sm:hidden">Tổng quan</span>
            )}
            {crumbs.map((c, i) => (
              <span
                key={c.href}
                className={clsx(
                  i === crumbs.length - 1 ? "flex" : "hidden sm:flex",
                  "min-w-0 items-center gap-1",
                )}
              >
                <ChevronRight className="hidden size-3.5 shrink-0 sm:block" />
                {i === crumbs.length - 1 ? (
                  <span className="truncate font-medium" style={{ color: "var(--fg)" }}>
                    {c.label}
                  </span>
                ) : (
                  <Link href={c.href} className="truncate hover:text-orange-700">
                    {c.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          {appLinks.length > 0 && (
            <div className="relative" ref={linksMenuRef}>
              <button
                type="button"
                onClick={() => setLinksMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-1.5 rounded-md border bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:text-sm"
                aria-expanded={linksMenuOpen}
                aria-label="Liên kết hệ thống"
              >
                <Link2 className="size-4 text-orange-700" />
                <span className="hidden sm:inline">Liên kết</span>
              </button>
              {linksMenuOpen && (
                <div className="absolute right-0 mt-1 w-60 rounded-lg border bg-white p-1.5 shadow-lg">
                  {appLinks.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setLinksMenuOpen(false)}
                      className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold text-slate-900">{item.label}</span>
                        <span className="block truncate text-xs text-slate-500">{item.subtitle}</span>
                      </span>
                      <ExternalLink className="size-4 shrink-0 text-slate-400" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          <ModeToggle />

          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-100"
              aria-expanded={userMenuOpen}
              aria-label="Tài khoản"
            >
              <span className="grid size-8 place-items-center rounded-full bg-orange-100 text-sm font-semibold text-orange-800">
                {userName.trim().slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-32 truncate text-[13px] font-medium">{userName}</span>
                <span className="block text-[11px] text-slate-500">{roleLabel}</span>
              </span>
            </button>
            {userMenuOpen && (
              <div className="absolute right-0 mt-1 w-56 rounded-lg border bg-white p-1.5 shadow-lg">
                <div className="border-b px-3 py-2 sm:hidden">
                  <div className="truncate text-sm font-semibold">{userName}</div>
                  <div className="text-xs text-slate-500">{roleLabel}</div>
                </div>
                {role === "ADMIN" && (
                  <Link href="/phan-quyen" onClick={() => setUserMenuOpen(false)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-slate-100">
                    <ShieldCheck className="size-4" />
                    Phân quyền
                  </Link>
                )}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-600 hover:bg-slate-100"
                  >
                    <LogOut className="size-4" />
                    Đăng xuất
                  </button>
                </form>
              </div>
            )}
          </div>
        </header>

        <main className="relative isolate w-full min-w-0 flex-1 px-3 pt-4 pb-24 md:p-5 lg:px-6">
          {logoUrl && (
            <div
              aria-hidden="true"
              className="school-watermark no-print pointer-events-none fixed inset-x-0 top-14 bottom-0 z-0 flex items-center justify-center overflow-hidden md:left-16 lg:left-60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt="" className="aspect-square w-[min(70vw,560px)] shrink-0 rounded-full object-cover" />
            </div>
          )}
          <div className="relative z-10 w-full min-w-0 space-y-4">{children}</div>
        </main>
      </div>

      {/* Thanh điều hướng dưới cho mobile giống EduConnect */}
      <nav
        aria-label="Điều hướng nhanh"
        className={clsx(
          "mobile-bottom-nav no-print fixed inset-x-0 bottom-0 z-30 grid border-t bg-white md:hidden",
          mobileItems.length === 4 ? "grid-cols-4" : "grid-cols-5",
        )}
      >
        {mobileItems.map((item) => {
          const active = isItemActive(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center text-[10px] leading-tight",
                active ? "font-semibold text-orange-700" : "text-slate-500",
              )}
            >
              <item.icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} />
              <span className="max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Ngăn kéo menu trên mobile */}
      {drawer && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <aside
            onClick={(e) => e.stopPropagation()}
            className="theme-sidebar absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col"
            style={{ color: "var(--sb-fg)" }}
          >
            <div className="flex shrink-0 items-center border-b sb-line pr-2">
              <Brand schoolName={schoolName} logoUrl={logoUrl} />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-white/10"
                aria-label="Đóng menu"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="min-h-0 flex-1 overflow-y-auto p-3" aria-label="Điều hướng trên điện thoại">
              <NavLinks groups={groups} path={path} onNavigate={() => setDrawer(false)} />
            </nav>
            {appLinks.length > 0 && (
              <div className="space-y-1 border-t sb-line p-3">
                {appLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-item flex items-center justify-between rounded-md px-3 py-2 text-xs"
                  >
                    <span>{item.label}</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
