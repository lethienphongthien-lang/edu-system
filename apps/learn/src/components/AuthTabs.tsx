import Link from "next/link";

const TABS = [["login", "Đăng nhập", "/dang-nhap"], ["register", "Đăng ký", "/dang-ky"], ["student", "Học sinh", "/hoc-sinh"]] as const;

export function AuthHead({ active, title, sub }: { active: (typeof TABS)[number][0] | null; title: string; sub?: string }) {
  return (
    <>
      {active && (
        <nav className="auth-tabs" aria-label="Chọn kiểu tài khoản">
          {TABS.map(([k, label, href]) => <Link key={k} href={href} aria-current={k === active ? "page" : undefined} className={k === active ? "on" : ""}>{label}</Link>)}
        </nav>
      )}
      <h1>{title}</h1>
      {sub && <p className="auth-sub">{sub}</p>}
    </>
  );
}
