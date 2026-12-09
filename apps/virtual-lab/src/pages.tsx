import { useEffect, useState } from "react";
import { FormulaList } from "./components/ExperimentShell";
import { Flashcards } from "./components/Flashcards";
import { Icon, SubjectIcon } from "./components/Icons";
import { VocabList } from "./components/VocabList";
import { EXPERIMENTS } from "./experiments/registry";
import { useLang } from "./lib/lang";
import { api } from "./lib/api";
import { useAuth } from "./lib/auth";
import { useProgress } from "./lib/progress";
import { useLearned } from "./lib/vocab";
import { SUBJECT_KEYS, SUBJECTS, type Subject } from "./types";

const grad = (s: Subject) => SUBJECTS[s].from;
const ALL_VOCAB = EXPERIMENTS.flatMap((e) => e.vocab.map((v) => ({ ...v, subject: e.subject, expId: e.id, expTitle: e.title })));

function SubjectTabs({ value, onChange }: { value: Subject | "all"; onChange: (v: Subject | "all") => void }) {
  const { t, s } = useLang();
  return (
    <div className="tabs pill">
      {(["all", ...SUBJECT_KEYS] as const).map((k) => (
        <button key={k} className={value === k ? "on" : ""} onClick={() => onChange(k)}>
          {k === "all" ? t("Tất cả", "All") : s(SUBJECTS[k].name)}
        </button>
      ))}
    </div>
  );
}

export function Home() {
  const { t, s, p } = useLang();
  const progress = useProgress();
  const learned = useLearned();
  const [filter, setFilter] = useState<Subject | "all">("all");
  const [q, setQ] = useState("");
  const done = EXPERIMENTS.filter((e) => progress[e.id]?.done).length;
  const needle = q.trim().toLowerCase();
  const shown = EXPERIMENTS.filter((e) => (filter === "all" || e.subject === filter) && (!needle || `${e.title.vi} ${e.title.en} ${e.summary.vi} ${e.summary.en}`.toLowerCase().includes(needle)));
  const next = EXPERIMENTS.find((e) => !progress[e.id]?.done) ?? EXPERIMENTS[0];

  return (
    <>
      <section className="hero">
        <div>
          <span className="chip">{t("Học bằng cách tự khám phá", "Learn by discovering")}</span>
          <h1>{t("Tự tay làm thí nghiệm, tự tìm ra quy luật.", "Run the experiment. Find the rule yourself.")}</h1>
          <p>{t("Dự đoán, chỉnh thông số, ghi số liệu để máy vẽ đồ thị và tìm quy luật cùng bạn. Mỗi bài có từ vựng tiếng Anh khoa học kèm phát âm.", "Predict, tweak the settings and record data; the computer graphs it and finds the pattern with you. Every lesson has science English with audio.")}</p>
          <a className="btn white" href={`#${next.id}`}>
            {done === 0 ? t("Bắt đầu thí nghiệm đầu tiên", "Start your first experiment") : t("Làm tiếp: ", "Continue: ") + s(next.title)} <Icon name="arrow" size={16} />
          </a>
        </div>
        <div className="hero-art" aria-hidden>
          {SUBJECT_KEYS.map((k) => (
            <span key={k} style={{ background: grad(k) }}>
              <SubjectIcon subject={k} size={34} />
            </span>
          ))}
        </div>
      </section>

      <section className="strip">
        <div><b>{done}/{EXPERIMENTS.length}</b><span>{t("thí nghiệm hoàn thành", "experiments completed")}</span></div>
        <div><b>{learned.length}/{ALL_VOCAB.length}</b><span>{t("từ vựng đã thuộc", "words learned")}</span></div>
        <div><b>{EXPERIMENTS.reduce((n, e) => n + e.formulas.length, 0)}</b><span>{t("công thức", "formulas")}</span></div>
        <div><b>3</b><span>{t("môn học", "subjects")}</span></div>
      </section>

      <div className="section-head">
        <h2>{t("Thí nghiệm", "Experiments")}</h2>
        <div className="title-actions">
          <input className="search" placeholder={t("Tìm thí nghiệm…", "Search experiments…")} value={q} onChange={(e) => setQ(e.target.value)} />
          <SubjectTabs value={filter} onChange={setFilter} />
        </div>
      </div>
      <div className="rows">
        {shown.length === 0 && <p className="muted">{t("Không tìm thấy thí nghiệm nào.", "No experiments found.")}</p>}
        {shown.map((e) => (
          <a key={e.id} href={`#${e.id}`} className="row">
            <span className="dot" style={{ background: grad(e.subject) }}><SubjectIcon subject={e.subject} size={20} /></span>
            <div className="row-main">
              <b>{s(e.title)}</b>
              <span>{p(e.summary)}</span>
            </div>
            <small className="row-meta">{s(SUBJECTS[e.subject].name)} · {e.level === "Cơ bản" ? t("Cơ bản", "Basic") : t("Trung bình", "Intermediate")} · {e.minutes} {t("phút", "min")}</small>
            <span className={`status ${progress[e.id]?.done ? "ok" : ""}`}>
              {progress[e.id]?.done ? <><Icon name="check" size={14} /> {progress[e.id].score}/{progress[e.id].total}</> : t("Chưa làm", "Not started")}
            </span>
          </a>
        ))}
      </div>
    </>
  );
}

export function Formulas() {
  const { t, s } = useLang();
  const [filter, setFilter] = useState<Subject | "all">("all");
  const [q, setQ] = useState("");
  const list = EXPERIMENTS.filter((e) => (filter === "all" || e.subject === filter) && (!q || JSON.stringify(e.formulas).toLowerCase().includes(q.toLowerCase()) || s(e.title).toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageTitle title={t("Cẩm nang công thức", "Formula handbook")} sub={t("Tất cả công thức xuất hiện trong các thí nghiệm, kèm ý nghĩa.", "Every formula from the experiments, with what it means.")} actions={
        <div className="title-actions">
          <input className="search" placeholder={t("Tìm công thức…", "Search formulas…")} value={q} onChange={(e) => setQ(e.target.value)} />
          <SubjectTabs value={filter} onChange={setFilter} />
        </div>
      } />
      {list.map((e) => (
        <section key={e.id} className="formula-block" style={{ "--accent": SUBJECTS[e.subject].from } as React.CSSProperties}>
          <h3>
            <span className="dot sm" style={{ background: grad(e.subject) }}><SubjectIcon subject={e.subject} size={14} /></span>
            {s(e.title)}
            <a href={`#${e.id}`}>{t("Mở thí nghiệm", "Open experiment")} →</a>
          </h3>
          <FormulaList c={e} />
        </section>
      ))}
      {list.length === 0 && <p className="muted">{t("Không tìm thấy.", "Nothing found.")}</p>}
    </>
  );
}

export function Vocabulary() {
  const { t } = useLang();
  const learned = useLearned();
  const [filter, setFilter] = useState<Subject | "all">("all");
  const [q, setQ] = useState("");
  const [hideKnown, setHideKnown] = useState(false);
  const [cards, setCards] = useState(false);
  const list = ALL_VOCAB.filter((v) => (filter === "all" || v.subject === filter) && (!hideKnown || !learned.includes(v.en)) && (!q || (v.en + v.vi).toLowerCase().includes(q.toLowerCase())));

  return (
    <>
      <PageTitle title={t("Từ vựng khoa học", "Science vocabulary")} sub={t(`${learned.length}/${ALL_VOCAB.length} từ đã thuộc · bấm loa để nghe`, `${learned.length}/${ALL_VOCAB.length} words learned · tap the speaker`)} actions={
        <div className="title-actions">
          <input className="search" placeholder={t("Tìm từ…", "Search words…")} value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="toggle"><input type="checkbox" checked={hideKnown} onChange={(e) => setHideKnown(e.target.checked)} /> {t("Ẩn từ đã thuộc", "Hide known")}</label>
          <button className={`btn sm ${cards ? "primary" : "ghost"}`} onClick={() => setCards((c) => !c)}>{cards ? t("Xem danh sách", "List view") : t("Ôn bằng thẻ", "Flashcards")}</button>
          <SubjectTabs value={filter} onChange={setFilter} />
        </div>
      } />
      {cards ? <Flashcards words={list.filter((v) => !learned.includes(v.en))} /> : <VocabList items={list} />}
      {!cards && list.length === 0 && <p className="muted">{t("Không có từ nào.", "No words.")}</p>}
      {!cards && <p className="muted small">{t("Mỗi từ lấy từ một thí nghiệm. Mở thí nghiệm để xem từ đó trong ngữ cảnh.", "Each word comes from an experiment. Open it to see the word in context.")}</p>}
    </>
  );
}

export function ProgressPage() {
  const { t, s } = useLang();
  const progress = useProgress();
  const learned = useLearned();
  const done = EXPERIMENTS.filter((e) => progress[e.id]?.done);
  const pct = Math.round((done.length / EXPERIMENTS.length) * 100);
  const scored = done.reduce((n, e) => n + progress[e.id].score, 0);
  const total = done.reduce((n, e) => n + progress[e.id].total, 0);
  return (
    <>
      <PageTitle title={t("Tiến độ học", "My progress")} sub={t("Theo dõi những gì bạn đã làm và đã học.", "Track what you have done and learned.")} />
      <section className="strip">
        <div><b>{pct}%</b><span>{t("hoàn thành", "complete")}</span></div>
        <div><b>{done.length}/{EXPERIMENTS.length}</b><span>{t("thí nghiệm", "experiments")}</span></div>
        <div><b>{total ? Math.round((scored / total) * 100) : 0}%</b><span>{t("điểm kiểm tra trung bình", "average quiz score")}</span></div>
        <div><b>{learned.length}/{ALL_VOCAB.length}</b><span>{t("từ vựng đã thuộc", "words learned")}</span></div>
      </section>

      <h2 className="sub-h">{t("Theo môn học", "By subject")}</h2>
      <div className="by-subject">
        {SUBJECT_KEYS.map((k) => {
          const list = EXPERIMENTS.filter((e) => e.subject === k);
          const d = list.filter((e) => progress[e.id]?.done).length;
          const words = ALL_VOCAB.filter((v) => v.subject === k);
          const wl = words.filter((v) => learned.includes(v.en)).length;
          return (
            <div key={k} className="subj-row">
              <span className="dot" style={{ background: grad(k) }}><SubjectIcon subject={k} size={20} /></span>
              <b>{s(SUBJECTS[k].name)}</b>
              <div className="bar-line"><span>{t("Thí nghiệm", "Experiments")} {d}/{list.length}</span><div className="bar"><i style={{ width: `${(d / list.length) * 100}%`, background: grad(k) }} /></div></div>
              <div className="bar-line"><span>{t("Từ vựng", "Vocabulary")} {wl}/{words.length}</span><div className="bar"><i style={{ width: `${(wl / words.length) * 100}%`, background: grad(k) }} /></div></div>
            </div>
          );
        })}
      </div>

      <h2 className="sub-h">{t("Chi tiết", "Details")}</h2>
      <div className="table-wrap">
        <table className="plain">
          <thead><tr><th>{t("Thí nghiệm", "Experiment")}</th><th>{t("Môn", "Subject")}</th><th>{t("Điểm kiểm tra", "Quiz score")}</th><th>{t("Từ vựng thuộc", "Words known")}</th><th /></tr></thead>
          <tbody>
            {EXPERIMENTS.map((e) => (
              <tr key={e.id}>
                <td>{s(e.title)}</td>
                <td>{s(SUBJECTS[e.subject].name)}</td>
                <td>{progress[e.id] ? `${progress[e.id].score}/${progress[e.id].total}` : "–"}</td>
                <td>{e.vocab.filter((v) => learned.includes(v.en)).length}/{e.vocab.length}</td>
                <td><a className="link" href={`#${e.id}`}>{progress[e.id]?.done ? t("Làm lại", "Redo") : t("Bắt đầu", "Start")} →</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AccountBox />
    </>
  );
}

function PageTitle({ title, sub, actions }: { title: string; sub: string; actions?: React.ReactNode }) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {actions}
    </header>
  );
}

function AccountBox() {
  const { t } = useLang();
  const { user, logout, resetData, deleteAccount } = useAuth();
  return (
    <section className="account">
      <h2 className="sub-h">{t("Tài khoản", "Account")}</h2>
      <p>
        <b>{user?.name}</b> · <span className="muted">{user?.email}</span>
      </p>
      <div className="btn-row">
        <button className="btn ghost sm" onClick={logout}><Icon name="logout" size={15} /> {t("Đăng xuất", "Log out")}</button>
        <button className="btn ghost sm" onClick={() => confirm(t("Xóa toàn bộ tiến độ, từ đã thuộc và số liệu đã ghi? Tài khoản vẫn giữ nguyên.", "Delete all progress, learned words and recorded data? Your account stays.")) && resetData()}>{t("Xóa dữ liệu học", "Delete learning data")}</button>
        <button className="btn ghost sm danger" onClick={() => confirm(t("Xóa vĩnh viễn tài khoản và mọi dữ liệu? Không thể khôi phục.", "Permanently delete your account and all data? This cannot be undone.")) && deleteAccount()}>{t("Xóa tài khoản", "Delete account")}</button>
      </div>
    </section>
  );
}

interface HistoryData {
  attempts: { experiment_id: string; score: number; total: number; created_at: string }[];
  records: { experiment_id: string; columns: { key: string; label: string; digits?: number }[]; row: Record<string, number>; created_at: string }[];
}

export function History() {
  const { t, s, lang } = useLang();
  const [data, setData] = useState<HistoryData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api<HistoryData>("/history").then(setData).catch(() => setFailed(true));
  }, []);
  const title = (id: string) => {
    const e = EXPERIMENTS.find((x) => x.id === id);
    return e ? s(e.title) : id;
  };
  const when = (iso: string) => new Date(iso).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  const groups = new Map<string, HistoryData["records"]>();
  data?.records.forEach((r) => groups.set(r.experiment_id, [...(groups.get(r.experiment_id) ?? []), r]));

  return (
    <>
      <PageTitle title={t("Lịch sử học", "Learning history")} sub={t("Các bài kiểm tra và số liệu bạn đã ghi, mới nhất ở trên.", "Your quizzes and recorded data, newest first.")} />
      {failed && <p className="auth-error">{t("Không tải được lịch sử. Hãy thử lại.", "Could not load your history. Please try again.")}</p>}
      {!data && !failed && <p className="muted">…</p>}
      {data && (
        <>
          <h2 className="sub-h">{t("Bài kiểm tra", "Quizzes")}</h2>
          {data.attempts.length === 0 ? (
            <p className="muted">{t("Chưa có bài kiểm tra nào. Hoàn thành tab “Kiểm tra” trong một thí nghiệm để lưu kết quả.", "No quizzes yet. Finish the “Quiz” tab in an experiment to save a result.")}</p>
          ) : (
            <div className="table-wrap">
              <table className="plain">
                <thead><tr><th>{t("Thời gian", "When")}</th><th>{t("Thí nghiệm", "Experiment")}</th><th>{t("Điểm", "Score")}</th></tr></thead>
                <tbody>
                  {data.attempts.map((a, i) => (
                    <tr key={i}>
                      <td>{when(a.created_at)}</td>
                      <td><a className="link" href={`#${a.experiment_id}`}>{title(a.experiment_id)}</a></td>
                      <td>{a.score}/{a.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="sub-h">{t("Số liệu đã ghi", "Recorded measurements")}</h2>
          {groups.size === 0 ? (
            <p className="muted">{t("Chưa có số liệu nào. Bấm “Ghi lại lần đo” trong một thí nghiệm.", "No data yet. Press “Record measurement” in an experiment.")}</p>
          ) : (
            [...groups.entries()].map(([id, rows]) => (
              <details key={id} className="hist-group">
                <summary>
                  <b>{title(id)}</b>
                  <span className="muted">{t(`${rows.length} lần đo · gần nhất ${when(rows[0].created_at)}`, `${rows.length} measurements · latest ${when(rows[0].created_at)}`)}</span>
                </summary>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>{t("Thời gian", "When")}</th>{rows[0].columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
                    <tbody>
                      {rows.slice(0, 30).map((r, i) => (
                        <tr key={i}><td>{when(r.created_at)}</td>{r.columns.map((c) => <td key={c.key}>{typeof r.row[c.key] === "number" ? r.row[c.key].toFixed(c.digits ?? 2) : "–"}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))
          )}
        </>
      )}
    </>
  );
}
