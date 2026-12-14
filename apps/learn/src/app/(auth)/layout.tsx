import { Brand, ThemeToggle } from "@/components/Shell";
import { Topbar } from "@/components/topbar";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="learn-navbar"><div className="learn-navbar-inner"><Brand /><ThemeToggle /></div></header>
      <main className="auth">
        <div className="auth-inner">
          <Topbar crumbs={[["Trang chủ", "/"], ["Tài khoản"]]} />
          <div className="auth-box">{children}</div>
        </div>
      </main>
    </>
  );
}
