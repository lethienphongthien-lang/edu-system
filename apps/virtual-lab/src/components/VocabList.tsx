import { Icon } from "./Icons";
import type { Vocab } from "../content/types";
import { useLang } from "../lib/lang";
import { speak, toggleLearned, useLearned } from "../lib/vocab";

export function VocabList({ items }: { items: Vocab[] }) {
  const { lang } = useLang();
  const learned = useLearned();
  return (
    <ul className="vocab">
      {items.map((v) => (
        <li key={v.en} className={learned.includes(v.en) ? "known" : ""}>
          <button className="icon-btn" aria-label={`Nghe / Listen: ${v.en}`} onClick={() => speak(v.en)}>
            <Icon name="speaker" size={16} />
          </button>
          <div className="v-main">
            <b>{v.en}</b>
            <span className="v-vi">{v.vi}</span>
            <small><span className="ex-en">{v.ex.en}</span>{lang !== "en" && <span className="vi-sub">{v.ex.vi}</span>}</small>
          </div>
          <label className="check">
            <input type="checkbox" checked={learned.includes(v.en)} onChange={() => toggleLearned(v.en)} />
            <span>{learned.includes(v.en) ? "✓" : ""}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
