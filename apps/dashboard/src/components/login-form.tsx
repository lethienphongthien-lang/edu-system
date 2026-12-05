"use client";
import { useActionState } from "react";
import { loginAction, type LoginState } from "@/lib/login-action";

export function LoginForm({ eduUrl, name, logo }: { eduUrl: string; name: string; logo: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <div className="login-bg"><div className="login">
      <div className="head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img className="logo" src={logo} alt="" /> : <div className="logo">{name.slice(0, 1).toUpperCase()}</div>}
        <div><h1>{name}</h1><div className="sub">Dashboard lãnh đạo</div></div>
      </div>
      <p className="sub" style={{ marginTop: 14 }}>Dành cho Hiệu trưởng, Hiệu phó và Quản trị tối cao.</p>
      <form action={action} className="login-form">
        <label>Tên đăng nhập<input name="username" autoComplete="username" autoFocus required /></label>
        <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
        {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
        <button type="submit" disabled={pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</button>
      </form>
      <p className="sub">Đăng nhập ở đây cũng đăng nhập luôn Cổng Đoàn và EduConnect. Hoặc <a href={`${eduUrl}/login`}>đăng nhập tại EduConnect</a>.</p>
    </div></div>
  );
}
