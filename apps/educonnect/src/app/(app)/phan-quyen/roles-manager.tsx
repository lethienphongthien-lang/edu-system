"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, ShieldCheck, X } from "lucide-react";
import { ROLE_LABEL } from "@/lib/nav";
import type { Role } from "@/lib/guard";
import { saveRoleAccount, searchRoleAccounts, type RoleAccount } from "@/components/layout/roles-actions";

const EDITABLE: Role[] = ["PRINCIPAL", "VICE_PRINCIPAL", "HOMEROOM_TEACHER", "SUBJECT_TEACHER", "LIBRARIAN"];

function EditDialog({ a, onClose, onSaved }: { a: RoleAccount | null; onClose: () => void; onSaved: (id: string, roles: Role[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sel, setSel] = useState<Role[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (a && !d.open) { setSel(a.roles); setErr(null); d.showModal(); document.body.style.overflow = "hidden"; }
    if (!a && d.open) d.close();
  }, [a]);
  const dirty = !!a && (sel.length !== a.roles.length || sel.some((r) => !a.roles.includes(r)));
  const save = () => a && start(async () => {
    const r = await saveRoleAccount(a.id, sel);
    if ("error" in r) setErr(r.error); else { onSaved(a.id, sel); onClose(); }
  });
  return (
    <dialog ref={ref} aria-label="Phân quyền tài khoản" onClose={() => { document.body.style.overflow = ""; onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(96vw,460px)] flex-col overflow-hidden rounded-xl border bg-white p-0 shadow-2xl open:flex backdrop:bg-black/50 max-sm:mb-0 max-sm:max-h-[94dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
      style={{ color: "var(--fg)", background: "var(--surface)" }}>
      {a && <>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3">
          <div className="min-w-0"><h2 className="truncate text-base font-semibold">{a.name}</h2><p className="truncate text-xs text-slate-500">{a.email}</p></div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-slate-100" aria-label="Đóng"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {a.locked ? <p className="text-sm text-slate-600">Quyền quản trị hệ thống được bảo vệ, không thể thay đổi vai trò của tài khoản này.</p>
            : a.student ? <p className="text-sm text-slate-600">Vai trò học sinh gắn với hồ sơ học sinh, không đổi ở đây.</p>
            : <>
              <p className="mb-2 text-sm font-medium">Vai trò</p>
              <div className="flex flex-wrap gap-2">
                {EDITABLE.map((r) => (
                  <button key={r} type="button" aria-pressed={sel.includes(r)} onClick={() => { setErr(null); setSel((s) => (s.includes(r) ? s.filter((x) => x !== r) : [...s, r])); }}
                    className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${sel.includes(r) ? "border-orange-600 bg-orange-600 text-white" : "bg-white text-slate-700 hover:border-orange-400"}`}>{ROLE_LABEL[r]}</button>
                ))}
              </div>
              {err && <p role="alert" className="mt-3 text-sm text-red-600">{err}</p>}
            </>}
        </div>
        {!a.locked && !a.student && (
          <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-3">
            <button type="button" onClick={onClose} className="h-9 rounded-md border px-4 text-sm hover:bg-slate-50">Hủy</button>
            <button type="button" disabled={!dirty || pending} onClick={save} className="h-9 rounded-md bg-orange-600 px-4 text-sm font-medium text-white disabled:opacity-40">{pending ? "Đang lưu…" : "Lưu"}</button>
          </div>
        )}
      </>}
    </dialog>
  );
}

export function RolesManager() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<RoleAccount[] | null>(null);
  const [edit, setEdit] = useState<RoleAccount | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => { searchRoleAccounts(q).then((r) => { if (live) setList(r); }).catch(() => { if (live) setList([]); }); }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const saved = (id: string, roles: Role[]) => setList((l) => l && l.map((x) => (x.id === id ? { ...x, roles } : x)));
  return (
    <div className="rounded-xl border bg-white shadow-sm" style={{ background: "var(--surface)" }}>
      <div className="border-b p-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo email hoặc họ tên" className="h-9 w-full rounded-md border bg-transparent pl-8 pr-3 text-sm" /></label>
      </div>
      <ul className="divide-y">
        {list === null ? <li className="p-6 text-center text-sm text-slate-500">Đang tải…</li>
          : list.length === 0 ? <li className="p-6 text-center text-sm text-slate-500">Không có tài khoản nào.</li>
          : list.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setEdit(a)} className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 ${a.active ? "" : "opacity-60"}`}>
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="block truncate text-xs text-slate-500">{a.email}</span></span>
                <span className="flex shrink-0 flex-wrap justify-end gap-1">
                  {a.roles.map((r) => <span key={r} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs">{r === "ADMIN" && <ShieldCheck className="size-3" />}{ROLE_LABEL[r]}</span>)}
                </span>
              </button>
            </li>
          ))}
      </ul>
      <EditDialog a={edit} onClose={() => setEdit(null)} onSaved={saved} />
    </div>
  );
}
