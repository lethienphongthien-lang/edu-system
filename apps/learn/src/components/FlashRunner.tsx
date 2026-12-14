"use client";
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import type { FlashCard } from "@/content/types";
import { useLocal, type CardState } from "@/lib/storage";
import { speak, stopSpeak } from "@/lib/speech";

const DAY = 86_400_000;
/** Lặp lại ngắt quãng đơn giản (kiểu SM-2): 0=Quên 1=Khó 2=Tốt 3=Dễ */
export function review(c: CardState | undefined, grade: 0 | 1 | 2 | 3, now: number): CardState {
  const cur = c ?? { ease: 2.5, interval: 0, due: 0, reps: 0 };
  if (grade === 0) return { ease: Math.max(1.3, cur.ease - 0.2), interval: 0, due: now + 60_000, reps: 0 };
  const ease = Math.max(1.3, cur.ease + (grade - 2) * 0.1);
  const interval = cur.reps === 0 ? (grade === 1 ? 1 : grade === 2 ? 1 : 3) : Math.max(1, Math.round((cur.interval || 1) * ease * (grade === 1 ? 0.6 : grade === 3 ? 1.3 : 1)));
  return { ease, interval, due: now + interval * DAY, reps: cur.reps + 1 };
}

export function FlashRunner({ student, subject, module, cards, speakLang }: { student: string; subject: string; module: string; cards: FlashCard[]; speakLang?: string }) {
  const [state, setState] = useLocal<Record<string, CardState>>(`edu:cards:${student}:${module}`, {});
  const [oldState] = useLocal<Record<string, CardState>>("edu:cards", {});
  const [flip, setFlip] = useState(false);
  const [mode, setMode] = useState<"due" | "all">("due");
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => { window.clearInterval(interval); stopSpeak(); };
  }, []);
  const due = cards.filter((c) => (state[c.id]?.due ?? 0) <= now);
  const card = mode === "due" ? due[0] : cards[index];
  const learned = cards.filter((c) => state[c.id]?.reps).length;
  const transferable = cards.filter((c) => !state[c.id] && oldState[`${subject}:${c.id}`]);

  if (!cards.length) return <div className="ui-empty"><b>Chưa có thẻ ghi nhớ</b></div>;

  function rate(grade: 0 | 1 | 2 | 3) {
    if (!card) return;
    const timestamp = Date.now();
    setState((prev) => ({ ...prev, [card.id]: review(prev[card.id], grade, timestamp) }));
    setNow(timestamp);
    setFlip(false);
  }

  function navigate(next: number) {
    stopSpeak();
    setFlip(false);
    setIndex(next);
  }

  return (
    <>
      <div className="vx-card">
        <div className="vx-row justify-between mb-3">
          <span><b>{learned}/{cards.length}</b> thẻ đã ghi nhớ · {due.length} cần ôn</span>
          <div className="vx-row">
            <button className={`vx-btn sm ${mode === "due" ? "" : "ghost"}`} type="button" aria-pressed={mode === "due"} onClick={() => { navigate(0); setMode("due"); }}>Đến hạn ôn</button>
            <button className={`vx-btn sm ${mode === "all" ? "" : "ghost"}`} type="button" aria-pressed={mode === "all"} onClick={() => { navigate(0); setMode("all"); }}>Tất cả thẻ</button>
          </div>
        </div>
        <div className="vx-bar"><i style={{ width: `${100 * learned / cards.length}%` }} /></div>
        {transferable.length > 0 && <button type="button" className="vx-btn ghost sm mt-3" onClick={() => setState((prev) => ({
          ...prev, ...Object.fromEntries(transferable.map((c) => [c.id, oldState[`${subject}:${c.id}`]])),
        }))}>Nhập tiến độ cũ trên thiết bị này</button>}
      </div>
      {card ? (
        <>
          <button type="button" className="vx-card learn-flash-card" aria-pressed={flip} onClick={() => setFlip(!flip)}>
            {card.tag && <span className="vx-tag">{card.tag}</span>}
            <strong>{flip ? card.back : card.front}</strong>
            {flip ? card.example && <em>{card.example}</em> : card.hint && <span className="vx-muted">{card.hint}</span>}
            <small className="vx-muted">{flip ? "Lật lại mặt trước" : "Lật để xem đáp án"}</small>
          </button>
          <div className="vx-row justify-center">
            {mode === "all" && <><button className="vx-btn ghost sm" type="button" disabled={index === 0} onClick={() => navigate(index - 1)}>Thẻ trước</button><span>{index + 1}/{cards.length}</span><button className="vx-btn ghost sm" type="button" disabled={index === cards.length - 1} onClick={() => navigate(index + 1)}>Thẻ tiếp</button></>}
            {speakLang && <button className="vx-btn ghost sm" type="button" onClick={() => speak(card.front, undefined, speakLang)}><Volume2 size={17} /> Phát âm</button>}
          </div>
          {flip && mode === "due" && <div className="vx-row justify-center mt-4">
            <button type="button" className="vx-btn ghost" onClick={() => rate(0)}>Quên</button>
            <button type="button" className="vx-btn ghost" onClick={() => rate(1)}>Khó</button>
            <button type="button" className="vx-btn" onClick={() => rate(2)}>Tốt</button>
            <button type="button" className="vx-btn ghost" onClick={() => rate(3)}>Dễ</button>
          </div>}
        </>
      ) : <div className="ui-empty"><b>Đã ôn hết thẻ đến hạn</b><p>Bạn vẫn có thể mở tất cả thẻ để xem lại.</p></div>}
    </>
  );
}
