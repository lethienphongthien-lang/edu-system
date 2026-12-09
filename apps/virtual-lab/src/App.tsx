import { useEffect, useState } from "react";
import { Icon, SubjectIcon } from "./components/Icons";
import { Logo } from "./components/Logo";
import { EXPERIMENTS } from "./experiments/registry";
import { useAuth } from "./lib/auth";
import { useLang, type Lang } from "./lib/lang";
import { setMode, useMode } from "./lib/mode";
import { useProgress } from "./lib/progress";
import { useTheme } from "./lib/theme";
import { Formulas, History, Home, ProgressPage, Vocabulary } from "./pages";
import { SUBJECT_KEYS, SUBJECTS } from "./types";

function useHash() {
  const [hash, setHash] = useState(location.hash.slice(1));
  useEffect(() => {
    const on = () => {
      setHash(location.hash.slice(1));
      scrollTo({ top: 0 });
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return hash;
}

const grad = (from: string, _to: string) => from;
const LANGS: [Lang, string][] = [["vi", "VI"], ["en", "EN"], ["bi", "VI · EN"]];

export function App() {
  const hash = useHash();
  const progress = useProgress();
  const { t, s, p, lang, setLang } = useLang();
  const side = (vi: string, en: string) => (lang === "vi" ? vi : en);
  const [theme, toggleTheme] = useTheme();
  const mode = useMode();
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [rail, setRail] = useState(() => localStorage.getItem("vlab:rail") === "1");
  const toggleRail = () => setRail((r) => (localStorage.setItem("vlab:rail", r ? "0" : "1"), !r));
  const current = EXPERIMENTS.find((e) => e.id === hash);
  const doneCount = EXPERIMENTS.filter((e) => progress[e.id]?.done).length;
  const pct = Math.round((doneCount / EXPERIMENTS.length) * 100);

  useEffect(() => setMenu(false), [hash]);
  // Môn của thí nghiệm đang xem tự mở ra; các môn khác giữ nguyên trạng thái người dùng chọn.
  useEffect(() => {
    const subj = EXPERIMENTS.find((e) => e.id === hash)?.subject;
    if (subj) setOpen((o) => ({ ...o, [subj]: true }));
  }, [hash]);

  const page = hash === "formulas" ? t("Công thức", "Formulas") : hash === "vocab" ? t("Từ vựng", "Vocabulary") : hash === "progress" ? t("Tiến độ học", "Progress") : hash === "history" ? t("Lịch sử học", "History") : t("Trang chủ", "Home");
  const link = (id: string, label: string, icon: "home" | "formula" | "book" | "chart" | "clock") => (
    <a href={`#${id}`} className={hash === id ? "active" : ""} title={label}>
      <Icon name={icon} />
      <span className="lbl">{label}</span>
    </a>
  );

  return (
    <div className={`app ${rail ? "rail" : ""}`}>
      <aside className={`sidebar ${menu ? "open" : ""} ${rail ? "rail" : ""}`}>
        <a href="#" className="brand" title={side("Phòng thí nghiệm ảo", "Virtual Lab")}>
          <Logo size={38} />
          <span className="lbl">{side("Phòng thí nghiệm ảo", "Virtual Lab")}<small>{side("Lý · Hóa · Sinh", "Physics · Chemistry · Biology")}</small></span>
        </a>
        <nav>
          {link("", side("Trang chủ", "Home"), "home")}
          {link("progress", side("Tiến độ học", "Progress"), "chart")}
          {link("history", side("Lịch sử học", "History"), "clock")}
          {link("formulas", side("Công thức", "Formulas"), "formula")}
          {link("vocab", side("Từ vựng", "Vocabulary"), "book")}
          {SUBJECT_KEYS.map((k) => {
            const list = EXPERIMENTS.filter((e) => e.subject === k);
            const isOpen = !!open[k];
            const done = list.filter((e) => progress[e.id]?.done).length;
            return (
              <div key={k} className={`nav-group ${isOpen ? "open" : ""}`}>
                <button className="group-head" aria-expanded={isOpen} title={side(SUBJECTS[k].name.vi, SUBJECTS[k].name.en)} onClick={() => (rail ? (toggleRail(), setOpen((o) => ({ ...o, [k]: true }))) : setOpen((o) => ({ ...o, [k]: !o[k] })))}>
                  <SubjectIcon subject={k} size={16} />
                  <span className="lbl">{side(SUBJECTS[k].name.vi, SUBJECTS[k].name.en)}</span>
                  <small className="lbl">{done}/{list.length}</small>
                  <Icon name="chevron" size={16} />
                </button>
                {isOpen && !rail &&
                  list.map((e) => (
                    <a key={e.id} href={`#${e.id}`} className={current?.id === e.id ? "active" : ""} title={side(e.title.vi, e.title.en)}>
                      <span>{side(e.title.vi, e.title.en)}</span>
                      {progress[e.id]?.done && <Icon name="check" size={14} />}
                    </a>
                  ))}
              </div>
            );
          })}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <span className="avatar" aria-hidden title={user?.name}>{(user?.name ?? "?").trim().charAt(0).toUpperCase()}</span>
            <span className="who lbl"><b>{user?.name}</b><small>{user?.email}</small></span>
            <button className="icon-btn lbl" aria-label={t("Đăng xuất", "Log out")} title={t("Đăng xuất", "Log out")} onClick={logout}><Icon name="logout" size={16} /></button>
          </div>
          <div className="meter lbl"><i style={{ width: `${pct}%` }} /></div>
          <small className="lbl">{doneCount}/{EXPERIMENTS.length} {side("thí nghiệm hoàn thành", "experiments completed")}</small>
          <button className="rail-toggle" onClick={toggleRail} aria-label={rail ? t("Mở rộng menu", "Expand menu") : t("Thu gọn menu", "Collapse menu")} title={rail ? t("Mở rộng menu", "Expand menu") : t("Thu gọn menu", "Collapse menu")}>
            <Icon name="chevron" size={16} />
            <span className="lbl">{t("Thu gọn", "Collapse")}</span>
          </button>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}

      <div className="content">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenu(true)}><Icon name="menu" size={20} /></button>
          <span className="crumbs">{current ? <><a href="#">{t("Thí nghiệm", "Experiments")}</a><span className="sep"> / </span><span className="sep">{s(SUBJECTS[current.subject].name)} / </span><b>{s(current.title)}</b></> : <b>{page}</b>}</span>
          {current && (
            <div className="seg lang mode-seg" role="group" aria-label={t("Mức độ", "Level")} title={t("Cơ bản: giải thích bằng lời. Nâng cao: thêm R², phương trình khớp, xuất CSV.", "Basic: plain-language explanations. Advanced: adds R², fitted equation, CSV export.")}>
              <button className={mode === "basic" ? "on" : ""} onClick={() => setMode("basic")}>{t("Cơ bản", "Basic")}</button>
              <button className={mode === "advanced" ? "on" : ""} onClick={() => setMode("advanced")}>{t("Nâng cao", "Advanced")}</button>
            </div>
          )}
          <div className="seg lang" role="group" aria-label="Language">
            {LANGS.map(([k, label]) => <button key={k} className={lang === k ? "on" : ""} onClick={() => setLang(k)}>{label}</button>)}
          </div>
          <button className="icon-btn" aria-label="Theme" onClick={toggleTheme}><Icon name={theme === "dark" ? "sun" : "moon"} size={19} /></button>
        </header>

        <main>
          {current ? (
            <div className="exp-page" style={{ "--accent": SUBJECTS[current.subject].from, "--accent-2": SUBJECTS[current.subject].to } as React.CSSProperties}>
              <div className="exp-hero" style={{ background: grad(SUBJECTS[current.subject].from, SUBJECTS[current.subject].to) }}>
                <div>
                  <span className="chip"><SubjectIcon subject={current.subject} size={15} /> {s(SUBJECTS[current.subject].name)}</span>
                  <h1>{s(current.title)}</h1>
                  <p>{p(current.summary)}</p>
                </div>
                <div className="meta">
                  <span>{current.level === "Cơ bản" ? t("Cơ bản", "Basic") : t("Trung bình", "Intermediate")}</span>
                  <span>~{current.minutes} {t("phút", "min")}</span>
                  {progress[current.id]?.done && <span>✓ {progress[current.id].score}/{progress[current.id].total}</span>}
                </div>
              </div>
              <current.Component key={current.id} />
            </div>
          ) : hash === "formulas" ? <Formulas />
            : hash === "vocab" ? <Vocabulary />
            : hash === "progress" ? <ProgressPage />
            : hash === "history" ? <History />
            : <Home />}
        </main>
      </div>
    </div>
  );
}
