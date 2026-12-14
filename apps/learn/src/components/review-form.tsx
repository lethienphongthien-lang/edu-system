"use client";
import { useActionState, useState } from "react";
import type { reviewWriting } from "@/actions/writing";

export function ReviewForm({ save, score, feedback, scale }: { save: (state: { error?: string; saved?: boolean }, form: FormData) => ReturnType<typeof reviewWriting>; score: string | null; feedback: string | null; scale: number }) {
  const [currentScore, setScore] = useState(score ?? "");
  const [currentFeedback, setFeedback] = useState(feedback ?? "");
  const [state, action, pending] = useActionState(save, {});
  return (
    <form action={action} className="vx-card vx-form">
      <h2>Chấm và gửi nhận xét</h2>
      <label className="fld"><span className="lbl">Điểm / {scale}</span><input className="vx-input" name="score" inputMode="decimal" value={currentScore} onChange={(e) => setScore(e.target.value)} maxLength={12} required /></label>
      <label className="fld"><span className="lbl">Nhận xét cho học sinh</span><textarea className="vx-textarea" rows={5} name="feedback" maxLength={4000} value={currentFeedback} onChange={(e) => setFeedback(e.target.value)} required /></label>
      {state.error && <p className="vx-danger" role="alert">{state.error}</p>}
      {state.saved && <p className="vx-ok" role="status">Đã gửi điểm và nhận xét cho học sinh.</p>}
      <button className="vx-btn justify-self-start" type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu điểm và nhận xét"}</button>
    </form>
  );
}
