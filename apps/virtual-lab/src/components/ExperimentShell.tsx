import { useState, type ReactNode } from "react";
import type { ExpContent } from "../content/types";
import { api } from "../lib/api";
import { useLang, type B } from "../lib/lang";
import { DataLab, type Column, type Rec } from "./DataLab";
import { Icon } from "./Icons";
import { Tex } from "./Tex";
import { Flashcards } from "./Flashcards";
import { Quiz } from "./Quiz";
import { VocabList } from "./VocabList";

interface Props {
  content: ExpContent;
  columns: Column[];
  /** Trả về số liệu hiện tại để ghi vào sổ, hoặc null nếu chưa đo được. */
  snapshot: () => Rec | null;
  needed: number;
  challenge?: { text: B; done: boolean };
  stage: ReactNode;
  controls: ReactNode;
}

type Tab = "data" | "rule" | "apps" | "vocab" | "quiz";

export function ExperimentShell({ content: c, columns, snapshot, needed, challenge, stage, controls }: Props) {
  const { t, p, s } = useLang();
  const [choice, setChoice] = useState<number | null>(null);
  const [records, setRecords] = useState<Rec[]>([]);
  const [tab, setTab] = useState<Tab>("data");
  const [open, setOpen] = useState(false);
  const [vocabView, setVocabView] = useState<"list" | "cards">("list");
  const unlocked = records.length >= needed;
  const tabs: [Tab, string][] = [
    ["data", t("Số liệu", "Data")],
    ["rule", t("Quy luật", "The rule")],
    ["apps", t("Ứng dụng", "Applications")],
    ["vocab", t("Từ vựng", "Vocabulary")],
    ["quiz", t("Kiểm tra", "Quiz")],
  ];

  const step = choice === null ? 1 : records.length === 0 ? 2 : !unlocked ? 3 : 4;
  const left = needed - records.length;
  const coach: [string, string][] = [
    [t("Dự đoán", "Predict"), t("Chọn một đáp án dự đoán ở phía dưới (đoán sai cũng không sao, đó là cách học).", "Pick a prediction below (a wrong guess is fine, that is how we learn).")],
    [t("Thử", "Try"), t("Kéo thanh trượt để thay đổi rồi quan sát mô phỏng. Khi đã thấy điều thú vị, bấm “Ghi lại lần đo”.", "Drag the sliders and watch the simulation. When you see something interesting, press “Record measurement”.")],
    [t("Ghi số liệu", "Record"), t(`Ghi thêm ${left} lần đo nữa. Mẹo: mỗi lần chỉ đổi MỘT đại lượng để so sánh được.`, `Record ${left} more measurement${left > 1 ? "s" : ""}. Tip: change only ONE quantity each time so you can compare.`)],
    [t("Rút ra quy luật", "Conclude"), t("Mở tab “Số liệu” để xem máy nhận ra điều gì, rồi sang tab “Quy luật” để đối chiếu công thức.", "Open the “Data” tab to see what the computer found, then the “The rule” tab to compare with the formula.")],
  ];

  return (
    <div className="shell">
      <section className="coach" aria-label={t("Hướng dẫn từng bước", "Step-by-step guide")}>
        <ol>
          {coach.map(([name], i) => (
            <li key={i} className={i + 1 < step ? "done" : i + 1 === step ? "now" : ""}>
              <span>{i + 1 < step ? "✓" : i + 1}</span>
              {name}
            </li>
          ))}
        </ol>
        <p>{coach[step - 1][1]}</p>
        <p className="coach-q">
          <b>{t("Câu hỏi cần trả lời: ", "Question to answer: ")}</b>
          {c.objectives[1] ? s(c.objectives[1]) : s(c.objectives[0])}
        </p>
      </section>

      <section className="sec intro">
        <div>
          <h2>{t("Mục tiêu", "Goals")}</h2>
          <ul>
            {c.objectives.map((o, i) => (
              <li key={i}>{p(o)}</li>
            ))}
          </ul>
        </div>
        <div className="predict">
          <h2>
            <span className="step-no">1</span> {t("Dự đoán trước khi thử", "Predict first")}
          </h2>
          <p>{p(c.prediction.q)}</p>
          <div className="choices">
            {c.prediction.options.map((o, i) => (
              <button key={i} disabled={choice !== null} className={`choice ${choice === null ? "" : i === c.prediction.answer ? "right" : i === choice ? "wrong" : ""}`} onClick={() => setChoice(i)}>
                {p(o)}
              </button>
            ))}
          </div>
          {choice !== null && (
            <p className="callout">
              <b>{choice === c.prediction.answer ? t("Chính xác! ", "Correct! ") : t("Chưa đúng. ", "Not quite. ")}</b>
              {t("Hãy tự kiểm chứng bằng thí nghiệm bên dưới.", "Now test it with the experiment below.")}
            </p>
          )}
        </div>
      </section>

      {challenge && (
        <div className={`mission ${challenge.done ? "done" : ""}`}>
          <Icon name={challenge.done ? "check" : "target"} size={20} />
          <div>
            <b>{t("Thử thách", "Challenge")}</b>
            <span>{p(challenge.text)}</span>
          </div>
          {challenge.done && <strong>{t("Hoàn thành!", "Done!")}</strong>}
        </div>
      )}

      <section className="sec lab">
        <h2>
          <span className="step-no">2</span> {t("Thí nghiệm", "Experiment")}
        </h2>
        <div className="lab-grid">
          <div className="stage-col">{stage}</div>
          <aside className="controls">
            {controls}
            <button
              className="btn accent block"
              onClick={() => {
                const s = snapshot();
                if (s) {
                  setRecords((r) => [...r, s]);
                  api("/records", "POST", { experimentId: c.id, columns: columns.map(({ key, label, digits }) => ({ key, label, digits })), row: s }).catch(() => {});
                }
              }}
            >
              <Icon name="plus" size={16} /> {t("Ghi lại lần đo", "Record measurement")} ({records.length})
            </button>
          </aside>
        </div>
      </section>

      <section className="sec">
        <h2>
          <span className="step-no">3</span> {t("Phân tích và học thêm", "Analyse and learn")}
        </h2>
        <div className="tabs" role="tablist">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </div>

        {tab === "data" && <DataLab columns={columns} records={records} onClear={() => setRecords([])} onRemove={(i) => setRecords((r) => r.filter((_, k) => k !== i))} filename={c.id} />}

        {tab === "rule" &&
          (!unlocked ? (
            <div className="empty">
              <p>{t(`Ghi lại ít nhất ${needed} lần đo với giá trị khác nhau để mở phần này (${records.length}/${needed}).`, `Record at least ${needed} different measurements to unlock this (${records.length}/${needed}).`)}</p>
              <div className="bar">
                <i style={{ width: `${Math.min(100, (records.length / needed) * 100)}%` }} />
              </div>
            </div>
          ) : !open ? (
            <div className="empty">
              <p>{t("Bạn đã có đủ số liệu. Hãy thử tự tìm quy luật ở tab “Số liệu” trước, rồi đối chiếu.", "You have enough data. Try finding the rule in the “Data” tab first, then compare.")}</p>
              <button className="btn primary" onClick={() => setOpen(true)}>
                {t("Xem công thức", "Show the formulas")}
              </button>
            </div>
          ) : (
            <div className="reveal">
              <p>{p(c.prediction.explain)}</p>
              <FormulaList c={c} />
              {c.insight && <p className="muted">{p(c.insight)}</p>}
            </div>
          ))}

        {tab === "apps" && (
          <ul className="apps">
            {c.applications.map((a, i) => (
              <li key={i}>{p(a)}</li>
            ))}
          </ul>
        )}

        {tab === "vocab" && (
          <>
            <div className="vocab-bar">
              <p className="muted small">{vocabView === "list" ? t("Bấm biểu tượng loa để nghe phát âm, đánh dấu những từ bạn đã thuộc.", "Press the speaker to hear the pronunciation and tick the words you know.") : t("Đoán nghĩa trước, rồi lật thẻ để kiểm tra.", "Guess the meaning first, then flip the card to check.")}</p>
              <div className="seg" role="group" aria-label={t("Cách học từ", "Study mode")}>
                <button className={vocabView === "list" ? "on" : ""} onClick={() => setVocabView("list")}>{t("Danh sách", "List")}</button>
                <button className={vocabView === "cards" ? "on" : ""} onClick={() => setVocabView("cards")}>{t("Ôn bằng thẻ", "Flashcards")}</button>
              </div>
            </div>
            {vocabView === "list" ? <VocabList items={c.vocab} /> : <Flashcards words={c.vocab.map((v) => ({ ...v, subject: c.subject, expId: c.id, expTitle: c.title }))} />}
          </>
        )}

        {tab === "quiz" && <Quiz id={c.id} questions={c.quiz} />}
      </section>
    </div>
  );
}

export function FormulaList({ c }: { c: ExpContent }) {
  const { p } = useLang();
  return (
    <ul className="formula-list">
      {c.formulas.map((f) => (
        <li key={f.expr}>
          <Tex tex={f.expr} />
          <span>{p(f.text)}</span>
        </li>
      ))}
    </ul>
  );
}
