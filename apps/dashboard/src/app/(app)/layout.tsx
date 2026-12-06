import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Nav } from "@/components/nav";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Dropdown } from "@/components/dropdown";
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
            <Dropdown className="dd-links" label="Liên kết" trigger={<><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>Liên kết</>}>
              <a role="menuitem" className="dd-item" href={doanUrl()} target="_blank" rel="noopener noreferrer"><span><b>Cổng Đoàn trường</b><small>Cổng thông tin Đoàn</small></span><ExtIcon /></a>
              <a role="menuitem" className="dd-item" href={eduUrl()} target="_blank" rel="noopener noreferrer"><span><b>EduConnect</b><small>Quản lý nhà trường, học tập</small></span><ExtIcon /></a>
              {library && <a role="menuitem" className="dd-item" href={library} target="_blank" rel="noopener noreferrer"><span><b>Thư viện</b><small>Tra cứu và mượn trả sách</small></span><ExtIcon /></a>}
            </Dropdown>
            <ThemeToggle initial={theme} />
            <Dropdown className="dd-user" label="Tài khoản" trigger={<><span className="avatar" aria-hidden>{(viewer.name.trim().split(/\s+/).pop() ?? "?").slice(0, 1).toUpperCase()}</span><span className="who-text"><b>{viewer.name}</b>{ROLE[viewer.role] !== viewer.name ? <span>{ROLE[viewer.role]}</span> : null}</span></>}>
              <div className="dd-head"><b>{viewer.name}</b><small>{ROLE[viewer.role]}</small></div>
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
