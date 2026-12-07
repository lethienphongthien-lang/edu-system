"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { searchBch, searchOfficeAccounts, setBchAction, setOfficeAction, type BchPerson, type OfficeAccount } from "@/actions/roles-dialog";

const OFFICES = [["SECRETARY", "Bí thư", "secretary"], ["RED_MONITOR", "Cờ đỏ", "monitor"], ["PRESIDENT", "Lớp trưởng", "president"]] as const;
const held = (a: OfficeAccount) => OFFICES.filter((o) => a[o[2]]).map((o) => o[1]);

function EditDialog({ a, onClose, onChange }: { a: OfficeAccount | null; onClose: () => void; onChange: (a: OfficeAccount) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [cur, setCur] = useState<OfficeAccount | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (a && !d.open) { setCur(a); setErr(null); d.showModal(); document.body.style.overflow = "hidden"; }
    if (!a && d.open) d.close();
  }, [a]);
  const toggle = (o: (typeof OFFICES)[number]) => cur && start(async () => {
    const key = o[2], next = !cur[key];
    setErr(null);
    const r = await setOfficeAction(cur.memberId, o[0], next);
    if (r.ok) {
      const upd = { ...cur, [key]: next, ...(key === "secretary" && next ? { monitor: false } : {}), ...(key === "monitor" && next ? { secretary: false } : {}) };
      setCur(upd); onChange(upd);
    } else setErr(r.error);
  });
  return (
    <dialog ref={ref} aria-label="Phân quyền" onClose={() => { document.body.style.overflow = ""; onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(96vw,460px)] flex-col overflow-hidden rounded-xl border border-border bg-white p-0 shadow-2xl open:flex backdrop:bg-black/50 max-sm:mb-0 max-sm:max-h-[94dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
      {cur && <>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="min-w-0"><h2 className="truncate text-base font-semibold">{cur.name}</h2><p className="truncate text-xs text-muted">{cur.code} · Chi đoàn {cur.dept}{cur.doanVien ? "" : " · thanh niên"}</p></div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-slate-100" aria-label="Đóng"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="mb-2 text-sm font-medium">Chức danh ở Chi đoàn</p>
          <div className="flex flex-wrap gap-2">
            {OFFICES.map((o) => (
              <button key={o[0]} type="button" disabled={pending} aria-pressed={cur[o[2]]} onClick={() => toggle(o)}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors disabled:opacity-50 ${cur[o[2]] ? "border-primary bg-primary text-white" : "border-border bg-white text-slate-700 hover:border-primary"}`}>{o[1]}</button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Lưu ngay khi bấm. Bí thư và Cờ đỏ không kiêm nhiệm; mỗi Chi đoàn một Bí thư (người cũ trở lại là đoàn viên).</p>
          {err && <p role="alert" className="mt-3 text-sm text-red-600">{err}</p>}
        </div>
        <div className="flex shrink-0 justify-end border-t border-border px-5 py-3"><button type="button" onClick={onClose} className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-white">Xong</button></div>
      </>}
    </dialog>
  );
}

function OfficesPanel() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<OfficeAccount[] | null>(null);
  const [edit, setEdit] = useState<OfficeAccount | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => { searchOfficeAccounts(q).then((r) => { if (live) setList(r); }).catch(() => { if (live) setList([]); }); }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  const changed = (a: OfficeAccount) => setList((l) => l && l.map((x) => (x.memberId === a.memberId ? a : x)));
  return (
    <div className="rounded-xl border border-border bg-white shadow-sm">
      <div className="border-b border-border p-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo họ tên hoặc mã" className="h-9 w-full rounded-md border border-border bg-transparent pl-8 pr-3 text-sm" /></label>
      </div>
      <ul className="divide-y divide-border">
        {list === null ? <li className="p-6 text-center text-sm text-muted">Đang tải…</li>
          : list.length === 0 ? <li className="p-6 text-center text-sm text-muted">Không có học sinh nào.</li>
          : list.map((a) => (
            <li key={a.memberId}>
              <button type="button" onClick={() => setEdit(a)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="block truncate text-xs text-muted">{a.code} · Chi đoàn {a.dept}</span></span>
                <span className="flex shrink-0 flex-wrap justify-end gap-1">
                  {held(a).length ? held(a).map((x) => <span key={x} className="whitespace-nowrap rounded-full bg-primary-light px-2 py-0.5 text-xs text-primary">{x}</span>) : <span className="text-xs text-muted">—</span>}
                </span>
              </button>
            </li>
          ))}
      </ul>
      <EditDialog a={edit} onClose={() => setEdit(null)} onChange={changed} />
    </div>
  );
}

const POSITIONS = ["Bí thư Đoàn trường", "Phó Bí thư Đoàn trường", "Ủy viên BCH Đoàn trường"];

function BchDialog({ p, canEdit, onClose, onDone }: { p: BchPerson | null; canEdit: boolean; onClose: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pos, setPos] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p && !d.open) { setPos(p.position ?? ""); setErr(null); d.showModal(); document.body.style.overflow = "hidden"; }
    if (!p && d.open) d.close();
  }, [p]);
  const run = (position: string | null) => p && start(async () => {
    const r = await setBchAction(p.id, position);
    if (r.ok) { onDone(); onClose(); } else setErr(r.error);
  });
  return (
    <dialog ref={ref} aria-label="Ban chấp hành" onClose={() => { document.body.style.overflow = ""; onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(96vw,460px)] flex-col overflow-hidden rounded-xl border border-border bg-white p-0 shadow-2xl open:flex backdrop:bg-black/50 max-sm:mb-0 max-sm:max-h-[94dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
      {p && <>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="min-w-0"><h2 className="truncate text-base font-semibold">{p.name}</h2><p className="truncate text-xs text-muted">{p.username}{p.teacher ? " · giáo viên" : ""}</p></div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 hover:bg-slate-100" aria-label="Đóng"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {!canEdit ? <p className="text-sm text-slate-600">Chỉ quản trị tối cao được bổ nhiệm, đổi chức danh hoặc thu hồi quyền Ban chấp hành.</p> : <>
            <p className="mb-2 text-sm font-medium">{p.bch ? "Chức danh trong Ban chấp hành" : "Bổ nhiệm vào Ban chấp hành"}</p>
            <input value={pos} onChange={(e) => { setPos(e.target.value); setErr(null); }} maxLength={60} placeholder="Ví dụ: Bí thư Đoàn trường" className="h-9 w-full rounded-md border border-border bg-transparent px-3 text-sm" />
            <div className="mt-2 flex flex-wrap gap-1.5">{POSITIONS.map((x) => <button key={x} type="button" onClick={() => setPos(x)} className="rounded-full border border-border px-2.5 py-1 text-xs hover:border-primary">{x}</button>)}</div>
            <p className="mt-3 text-xs text-muted">Thành viên BCH có quyền quản lý Cổng Đoàn nhưng không cấp hoặc thu hồi tài khoản BCH.</p>
            {err && <p role="alert" className="mt-3 text-sm text-red-600">{err}</p>}
          </>}
        </div>
        {canEdit && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-3">
            {p.bch && !p.locked ? <button type="button" disabled={pending} onClick={() => run(null)} className="h-9 rounded-md border border-red-300 px-3 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">Thu hồi</button> : <span />}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="h-9 rounded-md border border-border px-4 text-sm hover:bg-slate-50">Hủy</button>
              <button type="button" disabled={pending || pos.trim().length < 2} onClick={() => run(pos)} className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-white disabled:opacity-40">{pending ? "Đang lưu…" : p.bch ? "Lưu" : "Bổ nhiệm"}</button>
            </div>
          </div>
        )}
      </>}
    </dialog>
  );
}

function BchPanel() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ canEdit: boolean; people: BchPerson[] } | null>(null);
  const [edit, setEdit] = useState<BchPerson | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => { searchBch(q).then((r) => { if (live) setData(r); }).catch(() => { if (live) setData({ canEdit: false, people: [] }); }); }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, tick]);
  return (
    <div className="rounded-xl border border-border bg-white shadow-sm">
      <div className="border-b border-border p-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo họ tên hoặc tên đăng nhập" className="h-9 w-full rounded-md border border-border bg-transparent pl-8 pr-3 text-sm" /></label>
        <p className="mt-2 text-xs text-muted">Thành viên Ban chấp hành Đoàn trường và giáo viên có thể bổ nhiệm. Tài khoản BCH mới (không phải giáo viên) tạo ở Tài khoản &amp; Nhân sự.</p>
      </div>
      <ul className="divide-y divide-border">
        {data === null ? <li className="p-6 text-center text-sm text-muted">Đang tải…</li>
          : data.people.length === 0 ? <li className="p-6 text-center text-sm text-muted">Không có ai.</li>
          : data.people.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setEdit(a)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="block truncate text-xs text-muted">{a.username}{a.teacher ? " · giáo viên" : ""}</span></span>
                {a.bch ? <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${a.locked ? "bg-slate-100 text-muted" : "bg-primary-light text-primary"}`}>{a.locked ? "Đã khóa" : a.position ?? "BCH"}</span> : <span className="shrink-0 text-xs text-muted">—</span>}
              </button>
            </li>
          ))}
      </ul>
      <BchDialog p={edit} canEdit={!!data?.canEdit} onClose={() => setEdit(null)} onDone={() => setTick((n) => n + 1)} />
    </div>
  );
}

export function RolesManager() {
  const [tab, setTab] = useState<"dept" | "bch">("dept");
  const tabs = [["dept", "Chi đoàn (Bí thư, Cờ đỏ, Lớp trưởng)"], ["bch", "Ban chấp hành Đoàn trường"]] as const;
  return (
    <div className="space-y-3">
      <div role="tablist" className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-white p-1">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${tab === k ? "bg-primary font-medium text-white" : "text-slate-700 hover:bg-slate-50"}`}>{label}</button>
        ))}
      </div>
      {tab === "dept" ? <OfficesPanel /> : <BchPanel />}
    </div>
  );
}
