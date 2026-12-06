import { BookOpen, KeyRound, UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { loginAction } from "../actions";
import { getViewer, libraryReturnTo } from "@/lib/auth";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const params = await searchParams;
  const next = libraryReturnTo(typeof params.next === "string" ? params.next : null);
  if (await getViewer()) redirect(next);
  return <main className="login-shell"><section className="login-content">
    <div className="brand-mark large"><BookOpen size={32}/></div>
    <h1>Thư viện</h1><p>Đăng nhập để sử dụng thư viện</p>
    <form action={loginAction} className="stack">
      <input type="hidden" name="next" value={next}/>
      {params.error && <p className="notice error" role="alert">{String(params.error).slice(0,180)}</p>}
      <label>Tên đăng nhập<div className="login-input"><UserRound size={17}/><input name="username" autoComplete="username" maxLength={120} required/></div></label>
      <label>Mật khẩu<div className="login-input"><KeyRound size={17}/><input type="password" name="password" autoComplete="current-password" required/></div></label>
      <button className="button primary">Đăng nhập</button>
    </form>
  </section></main>;
}
