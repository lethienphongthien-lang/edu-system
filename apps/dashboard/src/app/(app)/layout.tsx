import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Nav } from "@/components/nav";

export const dynamic = "force-dynamic";

const loginUrl = () => `${(process.env.EDUCONNECT_URL ?? "http://localhost:3001").replace(/\/$/, "")}/login`;
const trim = (u: string) => u.replace(/\/$/, "");
const doanUrl = () => trim(process.env.DOAN_URL ?? "http://localhost:3000");
const eduUrl = () => trim(process.env.EDUCONNECT_URL ?? "http://localhost:3001");
const ROLE = { PRINCIPAL: "Hiệu trưởng", VICE_PRINCIPAL: "Hiệu phó", SUPERADMIN: "Quản trị tối cao" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (viewer.status === "anonymous") {
    return (
      <div className="center">
        <h1>Tổng quan nhà trường</h1>
        <p className="sub">Đăng nhập bằng tài khoản Hiệu trưởng hoặc Hiệu phó. Sau khi đăng nhập, quay lại trang này.</p>
        <a className="primary" href={loginUrl()}>Đăng nhập</a>
      </div>
    );
  }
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
    <div className="shell">
      <aside className="side">
        <div className="brand">Tổng quan<br />nhà trường</div>
        <Nav />
        <div className="ext">
          <div className="sub">Hệ thống khác</div>
          <a href={doanUrl()} target="_blank" rel="noopener noreferrer">Cổng Đoàn trường <span aria-hidden>↗</span></a>
          <a href={eduUrl()} target="_blank" rel="noopener noreferrer">EduConnect <span aria-hidden>↗</span></a>
        </div>
        <div className="who">
          <div>{viewer.name}</div>
          <div className="sub">{ROLE[viewer.role]}</div>
          <form action={logout}><button className="link">Đăng xuất</button></form>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}
