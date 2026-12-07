import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Nav } from "@/components/nav";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Dropdown } from "@/components/dropdown";
import Link from "next/link";
import { cookies } from "next/headers";
import { doanUrl, eduUrl, getSchool, libraryUrl } from "@/lib/school";

export const dynamic = "force-dynamic";

function ExtIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8 7h9v9" /></svg>;
}

const ROLE = { PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", SUPERADMIN: "Quản trị tối cao" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const sch = await getSchool();
  const library = libraryUrl();
  const theme = (await cookies()).get("dash_theme")?.value === "dark" ? "dark" : "light";
  if (viewer.status === "anonymous") return <LoginForm eduUrl={eduUrl()} name={sch.name} logo={sch.logo} />;
  if (viewer.status === "forbidden") {
    return (
      <div className="center">
        <h1>Không có quyền xem</h1>
        <p className="sub">Tài khoản {viewer.name} không có quyền xem dashboard (chỉ Hiệu trưởng, Hiệu phó và Quản trị tối cao).</p>
        <form action={logout}><button className="link">Đăng xuất</button></form>
      </div>
    );
  }
  const links = (
    <>
      <a role="menuitem" className="dd-item" href={doanUrl()} target="_blank" rel="noopener noreferrer"><span><b>Cổng Đoàn trường</b><small>Cổng thông tin Đoàn</small></span><ExtIcon /></a>
              <a role="menuitem" className="dd-item" href={eduUrl()} target="_blank" rel="noopener noreferrer"><span><b>EduConnect</b><small>Quản lý nhà trường, học tập</small></span><ExtIcon /></a>
              {library && <a role="menuitem" className="dd-item" href={library} target="_blank" rel="noopener noreferrer"><span><b>Thư viện</b><small>Tra cứu và mượn trả sách</small></span><ExtIcon /></a>}
    </>
  );
  return (
    <>
      <header className="topbar">
        <div className="topbar-row">
          <div className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="logo" src={sch.logo} alt="" />
            <div className="t"><b>{sch.name}</b><span>Dashboard lãnh đạo</span></div>
          </div>
          <Nav />
          <div className="topbar-right">
            <Dropdown className="dd-links hide-m" label="Liên kết" trigger={<><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg><span className="lbl">Liên kết</span></>}>
              {links}
            </Dropdown>
            <span className="hide-m"><ThemeToggle initial={theme} /></span>
            <Dropdown className="dd-user" label="Tài khoản" trigger={<><span className="avatar" aria-hidden>{(viewer.name.trim().split(/\s+/).pop() ?? "?").slice(0, 1).toUpperCase()}</span><span className="who-text"><b>{viewer.name}</b>{ROLE[viewer.role] !== viewer.name ? <span>{ROLE[viewer.role]}</span> : null}</span></>}>
              <div className="dd-head"><b>{viewer.name}</b><small>{ROLE[viewer.role]}</small></div>
              {viewer.role === "SUPERADMIN" ? (
                <Link role="menuitem" className="dd-item" href="/phan-quyen"><span><b>Phân quyền</b><small>Vai trò tài khoản ở từng app</small></span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3 4 6v6c0 4.5 3.2 7.7 8 9 4.8-1.3 8-4.5 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
                </Link>
              ) : null}
              <div className="only-m">
                <div className="dd-group">Liên kết</div>
                {links}
                <div className="dd-sep" />
                <ThemeToggle initial={theme} item />
                <div className="dd-sep" />
              </div>
              <form action={logout}>
                <button type="submit" role="menuitem" className="dd-item danger">
                  <span><b>Đăng xuất</b></span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                </button>
              </form>
            </Dropdown>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </>
  );
}
