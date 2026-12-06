"use client";

import { useState } from "react";
import { AlertCircle, BookOpen, Eye, EyeOff, Lock, User } from "lucide-react";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { loginAction } from "@/app/actions";

export function LoginForm({
  schoolName,
  logoUrl,
  error,
  next,
}: {
  schoolName: string;
  logoUrl: string;
  error?: string;
  next: string;
}) {
  const [show, setShow] = useState(false);

  return (
    <main className="auth-background relative flex min-h-screen items-center justify-center p-4 py-12 text-[var(--fg)] sm:p-6">
      <div className="absolute top-4 right-4 z-20">
        <ModeToggle />
      </div>

      <div className="relative flex w-full justify-center">
        <div className="w-full max-w-[420px] shrink-0">
          <div className="mb-6 flex flex-col items-center text-center">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt=""
                className="size-20 rounded-full bg-white object-cover shadow-lg ring-4 ring-orange-500/20"
              />
            ) : (
              <div
                className="theme-sidebar grid size-20 place-items-center rounded-full shadow-lg"
                style={{ color: "var(--sb-fg)" }}
              >
                <BookOpen className="size-9" />
              </div>
            )}
            <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {schoolName === "Thư viện" ? "Thư viện trường học" : schoolName}
            </h1>
            <p className="mt-1 text-xs font-semibold tracking-wider text-orange-600 uppercase">
              Cổng Quản lý Thư viện · Edu System
            </p>
          </div>

          <form
            action={loginAction}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-8"
          >
            <input type="hidden" name="next" value={next} />

            <div className="text-center">
              <h2 className="text-xl font-bold text-slate-900">Đăng nhập Thư viện</h2>
              <p className="mt-1 text-xs text-slate-500">
                Đăng nhập bằng tài khoản thư viện hoặc tài khoản Edu System.
              </p>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Tên đăng nhập hoặc Mã học sinh
              <span className="relative mt-1.5 block">
                <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="username"
                  autoComplete="username"
                  maxLength={120}
                  autoFocus
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3.5 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/15"
                  placeholder="vd: thuthu hoặc HS00000004"
                />
              </span>
            </label>

            <label className="block text-xs font-semibold text-slate-700">
              Mật khẩu
              <span className="relative mt-1.5 block">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-11 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/15"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{String(error).slice(0, 180)}</span>
              </div>
            )}

            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 text-sm font-semibold text-white shadow-md transition hover:bg-coral-700 active:scale-[0.99]"
            >
              Đăng nhập
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
