import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Nav } from "@/components/nav";
import { LoginForm } from "@/components/login-form";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const trim = (u: string) => u.replace(/\/$/, "");
const doanUrl = () => trim(process.env.DOAN_URL ?? "http://localhost:3000");
const eduUrl = () => trim(process.env.EDUCONNECT_URL ?? "http://localhost:3001");
const ROLE = { PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", SUPERADMIN: "Quản trị tối cao" } as const;

async function school() {
  const s = await prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { schoolName: true, logoUrl: true } }).catch(() => null);
  const logo = s?.logoUrl ? (s.logoUrl.startsWith("/") ? `${eduUrl()}${s.logoUrl}` : s.logoUrl) : "";
  return { name: s?.schoolName ?? "Nhà trường", logo: logo || "/favicon.svg" }; // giống EduConnect: logo trường, không có thì dùng biểu tượng mặc định
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const sch = await school();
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
          <div className="topbar-right">
            <a href={doanUrl()} target="_blank" rel="noopener noreferrer">Cổng Đoàn trường <span aria-hidden>↗</span></a>
            <a href={eduUrl()} target="_blank" rel="noopener noreferrer">EduConnect <span aria-hidden>↗</span></a>
            <div className="who">
              <div><b>{viewer.name}</b>{ROLE[viewer.role] !== viewer.name ? <span className="sub"> · {ROLE[viewer.role]}</span> : null}</div>
              <form action={logout}><button className="link">Đăng xuất</button></form>
            </div>
          </div>
        </div>
        <Nav />
      </header>
      <main>{children}</main>
    </>
  );
}
