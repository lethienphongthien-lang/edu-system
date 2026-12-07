"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { listRoleAccounts, saveRoleAccount, type RoleAccount, type RoleList } from "@/app/role-actions";

const LABEL: Record<string, string> = { ADMIN: "Quản trị", LIBRARIAN: "Thủ thư", READER: "Độc giả" };
type Cur = { role: string | null; override: boolean };

function EditDialog({ a, shared, onClose, onChange }: { a: RoleAccount | null; shared: boolean; onClose: () => void; onChange: (id: string, c: Cur) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [cur, setCur] = useState<Cur>({ role: null, override: false });
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (a && !d.open) { setCur({ role: a.role, override: a.override }); setMsg(null); d.showModal(); document.body.style.overflow = "hidden"; }
    if (!a && d.open) d.close();
  }, [a]);
  const set = (role: "ADMIN" | "LIBRARIAN" | null) => a && start(async () => {
    setMsg(null);
    const r = await saveRoleAccount(a.id, role);
    if ("error" in r) { setMsg(r.error); return; }
    const next = role === null ? { role: cur.role, override: false } : { role, override: true };
    setCur(next); onChange(a.id, next);
    if (role === null) setMsg("Đã về vai trò mặc định; tải lại trang để thấy vai trò áp dụng.");
  });
  const chip = (role: "ADMIN" | "LIBRARIAN" | null, text: string, on: boolean) => (
    <button key={text} type="button" disabled={pending} aria-pressed={on} onClick={() => set(role)}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors disabled:opacity-50 ${on ? "border-orange-600 bg-orange-600 text-white" : "bg-white text-slate-700 hover:border-orange-400"}`}>{text}</button>
  );
  return (
    <dialog ref={ref} aria-label="Phân quyền" onClose={() => { document.body.style.overflow = ""; onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(96vw,460px)] flex-col overflow-hidden rounded-xl border bg-white p-0 shadow-2xl open:flex backdrop:bg-black/50 max-sm:mb-0 max-sm:max-h-[94dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
      {a && <>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3">
          <div className="min-w-0"><h2 className="truncate text-base font-semibold">{a.name}</h2><p className="truncate text-xs text-slate-500">{a.username}</p></div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-slate-100" aria-label="Đóng"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {a.locked ? <p className="text-sm text-slate-600">{cur.role === "READER" ? "Tài khoản bạn đọc gắn với thẻ bạn đọc, không đổi vai trò ở đây." : "Không thể đổi vai trò của chính mình."}</p> : <>
            <p className="mb-2 text-sm font-medium">Vai trò Thư viện</p>
            <div className="flex flex-wrap gap-2">
              {chip("ADMIN", "Quản trị", cur.role === "ADMIN")}
              {chip("LIBRARIAN", "Thủ thư", cur.role === "LIBRARIAN")}
              {shared && cur.override && chip(null, "Mặc định", false)}
            </div>
            <p className="mt-3 text-xs text-slate-500">Lưu ngay khi bấm.{shared ? " Vai trò lưu riêng ở Thư viện, không theo EduConnect." : ""}</p>
            {msg && <p role="alert" className="mt-2 text-sm text-red-600">{msg}</p>}
          </>}
        </div>
        <div className="flex shrink-0 justify-end border-t px-5 py-3"><button type="button" onClick={onClose} className="h-9 rounded-md bg-orange-600 px-4 text-sm font-medium text-white">Xong</button></div>
      </>}
    </dialog>
  );
}

export function RolesManager() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<RoleList | null>(null);
  const [edit, setEdit] = useState<RoleAccount | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => { listRoleAccounts(q).then((r) => { if (live) setData(r); }).catch(() => { if (live) setData({ shared: true, accounts: [] }); }); }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const changed = (id: string, c: Cur) => setData((d) => d && { ...d, accounts: d.accounts.map((x) => (x.id === id ? { ...x, role: c.role as RoleAccount["role"], override: c.override } : x)) });
  return (
    <div className="rounded-xl border bg-white shadow-sm">
      <div className="border-b p-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên đăng nhập hoặc họ tên" className="h-9 w-full rounded-md border bg-transparent pl-8 pr-3 text-sm" /></label>
      </div>
      <ul className="divide-y">
        {data === null ? <li className="p-6 text-center text-sm text-slate-500">Đang tải…</li>
          : data.accounts.length === 0 ? <li className="p-6 text-center text-sm text-slate-500">Không có tài khoản nào.</li>
          : data.accounts.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setEdit(a)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="block truncate text-xs text-slate-500">{a.username}</span></span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs">{a.role ? LABEL[a.role] ?? a.role : "—"}</span>
              </button>
            </li>
          ))}
      </ul>
      <EditDialog a={edit} shared={!!data?.shared} onClose={() => setEdit(null)} onChange={changed} />
    </div>
  );
}
