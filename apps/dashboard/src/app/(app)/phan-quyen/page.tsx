import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { accountRoles, DOAN_ROLE, EDU_ROLE, LIB_ROLE, type AccountRow } from "@/lib/queries/accounts";
import { doanUrl, eduUrl, libraryUrl } from "@/lib/school";
import { AccountsTable } from "@/components/accounts-table";
import type { SP } from "@/lib/filters";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const APPS = [["", "Tất cả"], ["edu", "EduConnect"], ["doan", "Cổng Đoàn"], ["lib", "Thư viện"]] as const;

/** Phân quyền: tài khoản nào giữ vai trò gì ở app nào. Chỉ Quản trị tối cao; chỉ đọc, sửa ở trang quản lý tài khoản của từng app. */
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await getViewer();
  if (viewer.status !== "ok" || viewer.role !== "SUPERADMIN") redirect("/");
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 60).toLowerCase(), app = one(sp.app), role = one(sp.role);
  const { rows, libraryAvailable } = await accountRoles();
  const hasRole = (r: AccountRow) => {
    if (!role) return true;
    if (app === "edu") return r.edu.includes(role);
    if (app === "doan") return r.doan === role;
    if (app === "lib") return r.lib === role;
    return r.edu.includes(role) || r.doan === role || r.lib === role;
  };
  const shown = rows.filter((r) => (!q || r.fullName.toLowerCase().includes(q) || r.username.toLowerCase().includes(q)) && hasRole(r)
    && (!app || (app === "edu" ? r.edu.length > 0 : app === "doan" ? r.doan !== "EXTERNAL" : r.lib !== null)));
  const roleOptions = app === "edu" ? EDU_ROLE : app === "doan" ? DOAN_ROLE : app === "lib" ? LIB_ROLE : { ...EDU_ROLE, ...DOAN_ROLE, ...LIB_ROLE };
  const lib = libraryUrl();
  const manage: [string, string | null][] = [["EduConnect", `${eduUrl()}/phan-quyen`], ["Cổng Đoàn", `${doanUrl()}/phan-quyen`], ["Thư viện", lib ? `${lib.replace(/\/$/, "")}/phan-quyen` : null]];
  return (
    <>
      <header className="top">
        <div><h1>Phân quyền</h1><div className="sub">Tài khoản nào giữ vai trò gì ở từng app. Bấm một tài khoản để xem chi tiết; đổi vai trò ở trang Phân quyền của từng app (cần đăng nhập Admin app đó).</div></div>
        <form className="filters" method="get">
          <label>Ứng dụng<select name="app" defaultValue={app}>{APPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Vai trò<select name="role" defaultValue={role}><option value="">Tất cả</option>{Object.entries(roleOptions).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Tìm kiếm<input type="search" name="q" defaultValue={q} placeholder="Họ tên hoặc tên đăng nhập" /></label>
          <button type="submit">Áp dụng</button>
        </form>
      </header>
      <div className="chips" style={{ marginBottom: 12 }}>
        {manage.filter(([, href]) => href).map(([name, href]) => <a key={name} className="chip" href={href!} target="_blank" rel="noopener noreferrer">Phân quyền {name} ↗</a>)}
      </div>
      {!libraryAvailable ? <p className="sub" style={{ marginBottom: 12 }}>Chưa đọc được vai trò Thư viện (chưa cài Thư viện hoặc tài khoản đọc của dashboard chưa có quyền SELECT trên schema <code>library</code>).</p> : null}
      <AccountsTable libraryAvailable={libraryAvailable} links={manage.map(([name, href]) => ({ name, href }))}
        rows={shown.map((r) => ({ id: r.id, fullName: r.fullName, username: r.username, superAdmin: r.superAdmin, locked: r.status !== "ACTIVE",
          edu: r.edu.map((x) => EDU_ROLE[x] ?? x), doan: r.doan && r.doan !== "EXTERNAL" ? [DOAN_ROLE[r.doan] ?? r.doan] : [], lib: r.lib ? [LIB_ROLE[r.lib] ?? r.lib] : [] }))} />
    </>
  );
}
