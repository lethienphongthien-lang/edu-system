"use client";
import { useEffect, useRef, useState } from "react";

export type AccountView = { id: string; fullName: string; username: string; superAdmin: boolean; locked: boolean; edu: string[]; doan: string[]; lib: string[] };
type Link = { name: string; href: string | null };

function Chips({ items }: { items: string[] }) {
  return items.length ? <span className="chips">{items.map((x) => <span key={x} className="badge">{x}</span>)}</span> : <span className="sub">—</span>;
}

/** Bảng tài khoản: bấm một dòng mở hộp thoại xem vai trò ở từng app và đi tới trang Phân quyền của app đó để đổi. */
export function AccountsTable({ rows, links, libraryAvailable }: { rows: AccountView[]; links: Link[]; libraryAvailable: boolean }) {
  const [sel, setSel] = useState<AccountView | null>(null);
  const [limit, setLimit] = useState(30);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (sel && !d.open) d.showModal();
    if (!sel && d.open) d.close();
  }, [sel]);
  const apps: [string, string[], string | null][] = sel ? [["EduConnect", sel.edu, links[0].href], ["Cổng Đoàn", sel.doan, links[1].href], ["Thư viện", sel.lib, links[2].href]] : [];
  return (
    <>
      <div className="card">
        {rows.length === 0 ? <p className="empty">Không có tài khoản nào khớp.</p> : (
          <div className="tbl-wrap">
            <table className="tbl click">
              <thead><tr><th>Tài khoản</th><th>EduConnect</th><th>Cổng Đoàn</th><th>Thư viện</th></tr></thead>
              <tbody>
                {rows.slice(0, limit).map((r) => (
                  <tr key={r.id} tabIndex={0} onClick={() => setSel(r)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(r); } }}>
                    <td><b>{r.fullName}</b>{r.superAdmin ? <> <span className="badge good">Tối cao</span></> : null}{r.locked ? <> <span className="badge bad">Bị khóa</span></> : null}<br /><span className="sub">{r.username}</span></td>
                    <td><Chips items={r.edu} /></td><td><Chips items={r.doan} /></td><td><Chips items={r.lib} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > limit ? <div className="pager"><span>{limit}/{rows.length} tài khoản</span><button type="button" className="pg" onClick={() => setLimit((l) => l + 50)}>Hiện thêm</button></div> : null}
      </div>
      <dialog ref={ref} className="pq-dialog" aria-label="Vai trò tài khoản" onClose={() => setSel(null)} onMouseDown={(e) => { if (e.target === ref.current) setSel(null); }}>
        {sel && <>
          <div className="pq-head"><div><h2>{sel.fullName}</h2><span className="sub">{sel.username}</span></div><button type="button" className="pq-x" aria-label="Đóng" onClick={() => setSel(null)}>✕</button></div>
          <div className="pq-body">
            {apps.map(([name, roles, href]) => (
              <div key={name} className="pq-app">
                <div><b>{name}</b><div><Chips items={roles} /></div></div>
                {href ? <a className="pq-go" href={href} target="_blank" rel="noopener noreferrer">Phân quyền ↗</a> : null}
              </div>
            ))}
            {!libraryAvailable ? <p className="sub">Chưa đọc được vai trò Thư viện từ cơ sở dữ liệu.</p> : null}
            <p className="sub">Đổi vai trò ở trang Phân quyền của từng app (cần đăng nhập Admin app đó).</p>
          </div>
        </>}
      </dialog>
    </>
  );
}
