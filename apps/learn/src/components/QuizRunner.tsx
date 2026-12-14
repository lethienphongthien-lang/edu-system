"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Play, Square } from "lucide-react";
import type { QuizSet } from "@/content/types";
import type { PublicPart } from "@/lib/assessment";
import { speak, stopSpeak } from "@/lib/speech";
import { Quiz, type SubmitQuiz } from "./Quiz";

export function SetMedia({ set }: { set: Pick<QuizSet, "passage" | "speech"> }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { stopSpeak(); }, []);
  function toggle() {
    if (playing) { stopSpeak(); setPlaying(false); }
    else if (set.speech) {
      setPlaying(true);
      speak(set.speech.text, () => setPlaying(false), set.speech.lang);
    }
  }

  return (
    <>
      {set.passage && <div className="vx-card"><p className="vx-pass">{set.passage}</p></div>}
      {set.speech && (
        <div className="vx-row mb-4">
          <button type="button" className="vx-btn ghost sm" onClick={toggle}>
            {playing ? <><Square size={16} /> Dừng</> : <><Play size={16} /> Nghe đoạn đọc</>}
          </button>
          <small className="vx-muted">Giọng đọc do trình duyệt tạo ra</small>
        </div>
      )}
    </>
  );
}

export function QuizRunner({ sets, submit }: { sets: PublicPart["sets"]; submit: SubmitQuiz }) {
  const [idx, setIdx] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  if (!sets.length) return <div className="ui-empty"><b>Chưa có đề luyện</b></div>;
  if (idx === null) {
    return (
      <div className="vx-grid">
        {sets.map((s, i) => (
          <button key={i} type="button" className="vx-tile" disabled={!s.questions.length} onClick={() => setIdx(i)}>
            {s.tag && <span className="vx-tag">{s.tag}</span>}
            <h3>{s.title}</h3><p>{s.questions.length} câu hỏi</p>
          </button>
        ))}
      </div>
    );
  }
  const set = sets[idx];
  return (
    <>
      <button type="button" className="vx-btn ghost sm mb-4" onClick={() => setIdx(null)}><ArrowLeft size={16} /> Danh sách đề</button>
      <h2 className="mb-3">{set.title}</h2>
      {set.passage || set.speech ? (
        <div className="learn-split">
          <section className="learn-pane learn-pane-media" aria-label="Đoạn văn hoặc bài nghe" tabIndex={0}><SetMedia set={set} /></section>
          <section className="learn-pane learn-pane-questions" aria-label="Câu hỏi"><Quiz key={round} set={set} submit={submit} reset={() => setRound((n) => n + 1)} /></section>
        </div>
      ) : <Quiz key={round} set={set} submit={submit} reset={() => setRound((n) => n + 1)} />}
    </>
  );
}
