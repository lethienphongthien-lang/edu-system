"use client";
import Link from "next/link";
import { useState } from "react";
import { questionKey, type Picks, type PublicPart } from "@/lib/assessment";
import type { submitQuiz } from "@/actions/student";
import { stopSpeak } from "@/lib/speech";
import { AssessmentResult } from "./assessment-result";

type Saved = Extract<Awaited<ReturnType<typeof submitQuiz>>, { ok: true }>;
export type SubmitQuiz = (setId: string, key: string, picked: Picks) => ReturnType<typeof submitQuiz>;

export function Quiz({ set, submit, reset }: { set: PublicPart["sets"][number]; submit: SubmitQuiz; reset: () => void }) {
  const [picked, setPicked] = useState<Picks>({});
  const [done, setDone] = useState<Saved | null>(null);
  const [request, setRequest] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const answered = Object.keys(picked).length;

  async function send() {
    const key = request ?? crypto.randomUUID();
    setRequest(key);
    setError("");
    setBusy(true);
    try {
      const result = await submit(set.id, key, picked);
      if (result.ok) { stopSpeak(); setDone(result); }
      else setError(result.error);
    } catch { setError("Chưa xác nhận được kết quả. Hãy kiểm tra kết nối và bấm nộp lại."); }
    finally { setBusy(false); }
  }

  if (done) return <AssessmentResult detail={done.detail} actions={<><Link className="vx-btn ghost" href={`/hoc/ket-qua/${done.id}`}>Kết quả đã lưu</Link><button className="vx-btn" type="button" onClick={reset}>Làm lại</button></>} />;
  return (
    <>
      <p className="vx-muted" role="status">Đã trả lời {answered}/{set.questions.length} câu</p>
      <div className="vx-bar mb-4"><i style={{ width: `${100 * answered / set.questions.length}%` }} /></div>
      {set.questions.map((q, i) => {
        const key = questionKey(0, 0, i);
        return (
          <section key={key} className="vx-card">
            <h3>{i + 1}. {q.q}</h3>
            {q.options.map((option, choice) => (
              <button key={choice} type="button" disabled={!!request} aria-pressed={picked[key] === choice}
                className={`vx-opt ${picked[key] === choice ? "sel" : ""}`} onClick={() => setPicked((prev) => ({ ...prev, [key]: choice }))}>
                <b>{"ABCDEF"[choice]}.</b> <span>{option}</span>
              </button>
            ))}
          </section>
        );
      })}
      {error && <p className="vx-danger" role="alert">{error}</p>}
      <button className="vx-btn" type="button" onClick={send} disabled={busy || answered < set.questions.length}>{busy ? "Đang nộp…" : error ? "Thử nộp lại" : "Nộp bài"}</button>
    </>
  );
}
