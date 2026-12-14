"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { WritingTask } from "@/content/types";
import type { submitWriting } from "@/actions/writing";
import { countWords } from "@/lib/grading";
import { useLocal } from "@/lib/storage";

type Submit = (taskId: string, raw: string) => ReturnType<typeof submitWriting>;

function Task({ student, subject, module, t, initialId, send }: { student: string; subject: string; module: string; t: WritingTask; initialId?: string; send: Submit }) {
  const [previous] = useLocal<string>(`edu:draft:${subject}:${module}:${t.id}`, "");
  const [draft, setDraft] = useLocal<string | null>(`edu:draft:${student}:${module}:${t.id}`, null);
  const [legacy, setLegacy] = useState(false);
  const text = draft ?? (legacy ? previous : "");
  const [left, setLeft] = useState(t.minutes * 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [saved, setSaved] = useState(initialId);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 250);
    return () => window.clearInterval(timer);
  }, [deadline]);
  const words = countWords(text);
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const result = await send(t.id, text);
      if (result.ok) { setSaved(result.id); setDeadline(null); setDraft(""); }
      else setError(result.error);
    } catch { setError("Chưa xác nhận được lượt nộp. Bản nháp vẫn được giữ trong trình duyệt."); }
    finally { setBusy(false); setConfirm(false); }
  }

  return (
    <>
      <div className="vx-card">
        <h2>{t.title}</h2><p className="learn-preserve">{t.prompt}</p>
        {t.tips.length > 0 && <details><summary>Gợi ý làm bài</summary><ul>{t.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></details>}
      </div>
      {saved ? (
        <div className="ui-empty"><b>Bài viết đã nộp</b><Link className="vx-btn" href={`/hoc/bai-viet/${saved}`}>Xem bài và nhận xét</Link></div>
      ) : (
        <div className="vx-card vx-form">
          <div className="vx-row" style={{ justifyContent: "space-between" }}>
            <span>Số từ · <b className={words >= t.minWords ? "vx-ok" : "vx-muted"}>{words}</b> / tối thiểu {t.minWords}</span>
            <span className="vx-row"><b className="learn-timer">{clock}</b>
              <button type="button" className="vx-btn ghost sm" onClick={() => {
                if (deadline && left > 0) setDeadline(null);
                else { const seconds = left || t.minutes * 60; setLeft(seconds); setDeadline(Date.now() + seconds * 1000); }
              }}>{left === 0 ? "Tính giờ lại" : deadline ? "Tạm dừng" : "Bắt đầu tính giờ"}</button></span>
          </div>
          <label className="fld"><span className="lbl">Bài viết của bạn</span><textarea className="vx-textarea learn-writing-textarea" rows={12} value={text} maxLength={40000} disabled={busy} onChange={(e) => setDraft(e.target.value)} placeholder="Nhập nội dung tại đây…" /></label>
          {draft === null && previous && !legacy && <button className="vx-btn ghost sm justify-self-start" type="button" onClick={() => setLegacy(true)}>Mở bản nháp cũ trên thiết bị này</button>}
          <small className="vx-muted">Bản nháp được lưu trên thiết bị này.</small>
          {error && <p className="vx-danger" role="alert">{error}</p>}
          {confirm ? <div className="vx-row"><b>Gửi bài này cho giáo viên?</b><button type="button" className="vx-btn" disabled={busy} onClick={submit}>{busy ? "Đang gửi…" : "Xác nhận nộp"}</button><button type="button" className="vx-btn ghost" disabled={busy} onClick={() => setConfirm(false)}>Tiếp tục viết</button></div>
            : <button type="button" className="vx-btn justify-self-start" disabled={!text.trim() || words < t.minWords} onClick={() => setConfirm(true)}>Nộp bài viết</button>}
        </div>
      )}
    </>
  );
}

export function WritingRunner({ student, subject, module, tasks, submitted, send }: { student: string; subject: string; module: string; tasks: WritingTask[]; submitted: Record<string, string>; send: Submit }) {
  const [i, setI] = useState(0);
  const active = tasks[i];
  if (!active) return <div className="ui-empty"><b>Chưa có đề viết</b></div>;
  return (
    <>
      <nav className="ui-tabs learn-task-tabs" aria-label="Đề viết">
        {tasks.map((t, k) => <button key={t.id} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{t.title}</button>)}
      </nav>
      <Task key={active.id} student={student} subject={subject} module={module} t={active} initialId={submitted[active.id]} send={send} />
    </>
  );
}
