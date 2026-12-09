import { useEffect, useState } from "react";
import type { Vocab } from "../content/types";
import { useLang, type B } from "../lib/lang";
import { speak, toggleLearned, useLearned } from "../lib/vocab";
import { SUBJECTS, type Subject } from "../types";
import { Icon, SubjectIcon } from "./Icons";

/** Một từ kèm thông tin về thí nghiệm chứa nó. */
export type CardWord = Vocab & { subject: Subject; expId: string; expTitle: B };

export function Flashcards({ words }: { words: CardWord[] }) {
  const { t, s, lang } = useLang();
  const learned = useLearned();
  const [order] = useState(() => [...words].sort(() => Math.random() - 0.5));
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const queue = order.filter((w) => !learned.includes(w.en));
  const w = queue.length ? queue[i % queue.length] : undefined;

  const flip = () => setShow((x) => !x);
  const later = () => (setShow(false), setI((n) => n + 1));
  const know = () => {
    if (!w) return;
    toggleLearned(w.en); // từ này rời khỏi hàng đợi nên từ kế tiếp tự dồn lên
    setShow(false);
  };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === " ") (e.preventDefault(), flip());
      else if (e.key === "ArrowRight") later();
      else if (e.key === "Enter") know();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  if (!w)
    return (
      <div className="empty">
        <Icon name="check" size={32} />
        <p>{t("Bạn đã thuộc hết các từ trong mục này. Giỏi lắm!", "You know every word here. Well done!")}</p>
      </div>
    );

  const pos = (i % queue.length) + 1;
  return (
    <div className="fc">
      <div className="fc-progress">
        <div className="bar"><i style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
        <small>{t(`Thẻ ${pos}/${queue.length} còn lại`, `Card ${pos} of ${queue.length} left`)}</small>
      </div>

      <article className={`fc-card ${show ? "flipped" : ""}`} style={{ "--sc": SUBJECTS[w.subject].from } as React.CSSProperties} onClick={flip}>
        <div className="fc-top">
          <a className="fc-src" href={`#${w.expId}`} onClick={(e) => e.stopPropagation()}>
            <SubjectIcon subject={w.subject} size={14} /> {s(SUBJECTS[w.subject].name)} · {s(w.expTitle)}
          </a>
          <button className="icon-btn" aria-label={t("Nghe phát âm", "Listen")} onClick={(e) => (e.stopPropagation(), speak(w.en))}>
            <Icon name="speaker" size={18} />
          </button>
        </div>
        <h2>{w.en}</h2>
        {show ? (
          <div className="fc-back">
            <p className="fc-vi">{w.vi}</p>
            <p className="fc-ex">“{w.ex.en}”</p>
            {lang !== "en" && <p className="vi-sub">{w.ex.vi}</p>}
          </div>
        ) : (
          <p className="fc-hint">{t("Nghĩ nghĩa của từ này, rồi bấm vào thẻ để kiểm tra", "Think of the meaning, then click the card to check")}</p>
        )}
      </article>

      <div className="fc-actions">
        <button className="btn ghost" onClick={later}>{t("Chưa thuộc", "Not yet")} <Icon name="arrow" size={16} /></button>
        <button className="btn primary" onClick={know}><Icon name="check" size={16} /> {t("Đã thuộc", "I know it")}</button>
      </div>
      <p className="fc-keys"><kbd>Space</kbd> {t("lật thẻ", "flip")} · <kbd>→</kbd> {t("chưa thuộc", "not yet")} · <kbd>Enter</kbd> {t("đã thuộc", "know it")}</p>
    </div>
  );
}

