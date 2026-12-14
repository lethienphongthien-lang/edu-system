"use client";
import { useState, useTransition } from "react";
import type { Result } from "@/actions/teacher";

export function ModuleMeta({ kind, title, desc, speakLang, visible, save }: { kind: string; title: string; desc: string; speakLang?: string; visible: boolean; save: (i: { title: string; desc: string; speakLang?: string; visible: boolean }) => Promise<Result> }) {
  const [t, setT] = useState(title), [d, setD] = useState(desc), [l, setL] = useState(speakLang ?? "");
  const [published, setPublished] = useState(visible);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="vx-card vx-form">
      <div className="two">
        <label className="fld"><span className="lbl">Tên mô-đun</span><input className="vx-input" value={t} onChange={(e) => setT(e.target.value)} /></label>
        <label className="fld"><span className="lbl">Mô tả ngắn</span><input className="vx-input" value={d} onChange={(e) => setD(e.target.value)} /></label>
      </div>
      {kind === "flashcards" && <label className="fld"><span className="lbl">Ngôn ngữ phát âm mặt trước</span><span className="hint">Ví dụ en-US. Để trống nếu không cần nút loa.</span><input className="vx-input" style={{ maxWidth: 220, marginTop: ".35rem" }} value={l} onChange={(e) => setL(e.target.value)} /></label>}
      <label className="ui-kind"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />Hiện mô-đun cho học sinh</label>
      <div className="vx-row">
        <button type="button" className="vx-btn" disabled={pending} onClick={() => start(async () => { const r = await save({ title: t, desc: d, speakLang: l, visible: published }); setMsg(r.ok ? { ok: true, t: "Đã lưu." } : { ok: false, t: r.error }); })}>{pending ? "Đang lưu…" : "Lưu"}</button>
        {msg && <span role="status" className={msg.ok ? "vx-ok" : ""} style={msg.ok ? undefined : { color: "#dc2626", fontWeight: 600 }}>{msg.t}</span>}
      </div>
    </div>
  );
}
