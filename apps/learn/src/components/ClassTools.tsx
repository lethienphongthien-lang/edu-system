"use client";
import { useState, useTransition } from "react";
import type { Result } from "@/actions/teacher";

type Cred = { name: string; username: string; password: string };
type Props = {
  code: string;
  add: (names: string) => Promise<Result<{ created: Cred[] }>>;
  reset: (studentId: string) => Promise<Result<{ username: string; password: string }>>;
};

export function AddStudents({ code, add, backHref }: Pick<Props, "code" | "add"> & { backHref: string }) {
  const [names, setNames] = useState("");
  const [creds, setCreds] = useState<Cred[]>([]);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    const r = await add(names);
    if (r.ok) { setCreds(r.created); setNames(""); setErr(""); } else setErr(r.error);
  });
  const copy = () => navigator.clipboard.writeText(`Mã lớp: ${code}\n` + creds.map((c) => `${c.name}\t${c.username}\t${c.password}`).join("\n"));
  return (
    <div className="vx-card">
      <b>Thêm học sinh</b>
      <p className="vx-sm vx-muted" style={{ margin: ".25rem 0" }}>Mỗi dòng một họ tên. Hệ thống tự tạo tên đăng nhập và mật khẩu.</p>
      <textarea className="vx-textarea" style={{ minHeight: 110 }} value={names} onChange={(e) => setNames(e.target.value)} placeholder={"Nguyễn Văn An\nTrần Thị Bình"} />
      {err && <p role="alert" style={{ color: "#dc2626" }}>{err}</p>}
      <button type="button" className="vx-btn" style={{ marginTop: ".5rem" }} disabled={pending || !names.trim()} onClick={submit}>{pending ? "Đang tạo…" : "Tạo tài khoản"}</button>
      {creds.length > 0 && (
        <div style={{ marginTop: "1rem" }}>
          <p className="vx-ok">Đã tạo {creds.length} tài khoản. Mật khẩu chỉ hiển thị một lần này, hãy lưu hoặc in ngay.</p>
          <table className="vx-table"><thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Mật khẩu</th></tr></thead>
            <tbody>{creds.map((c) => <tr key={c.username}><td>{c.name}</td><td><code>{c.username}</code></td><td><code>{c.password}</code></td></tr>)}</tbody></table>
          <div className="vx-row" style={{ marginTop: ".5rem" }}>
            <button type="button" className="vx-btn ghost sm" onClick={copy}>Sao chép</button>
            <button type="button" className="vx-btn ghost sm" onClick={() => window.print()}>In</button>
            <a className="vx-btn sm" href={backHref}>Xong, xem danh sách</a>
          </div>
        </div>
      )}
    </div>
  );
}

export function ResetButton({ studentId, reset }: { studentId: string; reset: Props["reset"] }) {
  const [out, setOut] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="vx-btn ghost sm" disabled={pending} onClick={() => confirm("Đặt lại mật khẩu cho học sinh này?") && start(async () => {
        const r = await reset(studentId);
        setOut(r.ok ? `Mật khẩu mới: ${r.password}` : r.error);
      })}>Đặt lại mật khẩu</button>
      {out && <div className="vx-sm vx-ok" role="status">{out}</div>}
    </>
  );
}

export function RenameClass({ name, save }: { name: string; save: (n: string) => Promise<Result> }) {
  const [v, setV] = useState(name);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="vx-card vx-form">
      <label className="fld"><span className="lbl">Tên lớp</span><input className="vx-input" value={v} onChange={(e) => setV(e.target.value)} maxLength={100} /></label>
      <div className="vx-row">
        <button type="button" className="vx-btn" disabled={pending} onClick={() => start(async () => { const r = await save(v); setMsg(r.ok ? { ok: true, t: "Đã lưu." } : { ok: false, t: r.error }); })}>{pending ? "Đang lưu…" : "Lưu"}</button>
        {msg && <span role="status" className={msg.ok ? "vx-ok" : ""} style={msg.ok ? undefined : { color: "#dc2626", fontWeight: 600 }}>{msg.t}</span>}
      </div>
    </div>
  );
}
