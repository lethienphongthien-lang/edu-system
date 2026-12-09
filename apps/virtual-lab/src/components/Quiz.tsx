import { useState } from "react";
import type { QuizItem } from "../content/types";
import { useLang } from "../lib/lang";
import { markDone } from "../lib/progress";
import { Icon } from "./Icons";

export function Quiz({ id, questions }: { id: string; questions: QuizItem[] }) {
  const { t, p } = useLang();
  const [picked, setPicked] = useState<(number | null)[]>(questions.map(() => null));
  const [done, setDone] = useState(false);
  const score = picked.filter((v, i) => v === questions[i].answer).length;

  return (
    <div className="quiz">
      {questions.map((q, i) => (
        <div key={i} className="quiz-q">
          <p>
            <b>{i + 1}.</b> {p(q.q)}
          </p>
          <div className="choices">
            {q.options.map((o, k) => {
              const state = !done ? (picked[i] === k ? "sel" : "") : k === q.answer ? "right" : picked[i] === k ? "wrong" : "";
              return (
                <button key={k} className={`choice ${state}`} disabled={done} onClick={() => setPicked((arr) => arr.map((v, j) => (j === i ? k : v)))}>
                  {p(o)}
                </button>
              );
            })}
          </div>
          {done && <p className="why">{p(q.why)}</p>}
        </div>
      ))}
      {!done ? (
        <button
          className="btn primary"
          disabled={picked.some((v) => v === null)}
          onClick={() => {
            setDone(true);
            markDone(id, score, questions.length);
          }}
        >
          {t("Nộp bài", "Submit")}
        </button>
      ) : (
        <div className="result">
          <Icon name="check" size={20} /> {t(`Bạn đúng ${score}/${questions.length} câu. Tiến độ đã được lưu.`, `You got ${score}/${questions.length} right. Progress saved.`)}
          <button className="btn ghost sm" onClick={() => (setDone(false), setPicked(questions.map(() => null)))}>
            {t("Làm lại", "Retry")}
          </button>
        </div>
      )}
    </div>
  );
}
