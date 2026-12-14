"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Flag, Timer } from "lucide-react";
import { startExam, saveExamChoice, finishExam } from "@/actions/exam";
import { questionKey, type Assessment, type Picks } from "@/lib/assessment";
import type { ExamView } from "@/lib/exam-session";
import { useLocal } from "@/lib/storage";
import { stopSpeak } from "@/lib/speech";
import { AssessmentResult } from "./assessment-result";
import { SetMedia } from "./QuizRunner";

type Saved = { id: string; detail: Assessment };

const noopSubscribe = () => () => {};
/** Đưa thanh trạng thái lên hàng tiêu đề của trang (nếu có chỗ), nếu không thì hiện tại chỗ. */
function InHead({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const slot = ready ? document.getElementById("head-slot") : null;
  return slot ? createPortal(children, slot) : <div className="vx-card">{children}</div>;
}

function ExamInProgress({ session, onDone }: { session: ExamView; onDone: (result: Saved) => void }) {
  const [expires] = useState(() => Date.now() + session.seconds * 1000);
  const [left, setLeft] = useState(session.seconds);
  const [picked, setPicked] = useState<Picks>(session.picked);
  const [marked, setMarked] = useLocal<Record<string, boolean>>(`edu:exam:flags:${session.id}`, {});
  const [position, setIndex] = useLocal<number>(`edu:exam:group:${session.id}`, 0);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState<Picks>({});
  const [error, setError] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const queue = useRef(Promise.resolve());
  const autoAttempted = useRef(false);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const groups = session.parts.flatMap((part, p) => part.sets.map((set, s) => ({
    part: part.title, set, mediaKey: `${p}:${s}`,
    items: set.questions.map((question, q) => ({ key: questionKey(p, s, q), question })),
  })));
  let counter = 0;
  const numbered = groups.map((g) => ({ ...g, items: g.items.map((it) => ({ ...it, number: ++counter })) }));
  const entries = numbered.flatMap((g, gi) => g.items.map((it) => ({ ...it, group: gi })));
  const gIndex = numbered[position] ? position : 0;
  const group = numbered[gIndex];
  const hasMedia = !!(group.set.passage || group.set.speech);

  const submit = useCallback(async () => {
    setFinishing(true);
    setConfirm(false);
    setError("");
    await queue.current;
    try {
      const saved = await finishExam(session.id);
      if (!saved.ok) throw new Error(saved.error);
      stopSpeak();
      onDone(saved.result);
    } catch {
      setError("Chưa xác nhận được lượt nộp. Hãy kiểm tra kết nối và bấm nộp lại.");
      setFinishing(false);
    }
  }, [session.id, onDone]);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((expires - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [expires]);

  useEffect(() => {
    if (left !== 0 || autoAttempted.current) return;
    autoAttempted.current = true;
    void submit();
  }, [left, submit]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (pending || Object.keys(failed).length) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending, failed]);

  function select(key: string, choice: number) {
    setPicked((prev) => ({ ...prev, [key]: choice }));
    setPending((n) => n + 1);
    queue.current = queue.current.then(async () => {
      try {
        const saved = await saveExamChoice(session.id, key, choice);
        if (!saved.ok) throw new Error(saved.error);
        if (saved.result) { stopSpeak(); onDone(saved.result); }
        setFailed((prev) => {
          if (!(key in prev)) return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
      } catch {
        setFailed((prev) => ({ ...prev, [key]: choice }));
      } finally {
        setPending((n) => n - 1);
      }
    });
  }

  function navigate(next: number, key?: string) {
    setIndex(next);
    window.setTimeout(() => {
      const target = key ? document.getElementById(`q-${key}`) : null;
      if (target) target.scrollIntoView({ block: "center" });
      else questionHeading.current?.focus({ preventScroll: true });
    }, 0);
  }

  const answered = entries.filter(({ key }) => picked[key] !== undefined).length;
  const failedCount = Object.keys(failed).length;
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  return (
    <>
      <InHead><div className="learn-exam-status">
        <span className={left < 120 ? "vx-danger learn-timer" : "learn-timer"}><Timer size={20} aria-hidden /> <b aria-label="Thời gian còn lại">{clock}</b></span>
        <span>{answered}/{entries.length} câu đã trả lời</span>
        <button className="vx-btn" type="button" disabled={finishing} onClick={() => left ? setConfirm(true) : void submit()}>{finishing ? "Đang nộp…" : "Nộp bài"}</button>
        <small className="vx-muted" role="status">{pending ? "Đang lưu đáp án…" : failedCount ? `${failedCount} câu chưa lưu` : "Đáp án đã lưu"}</small>
      </div></InHead>
      {error && <p className="vx-danger" role="alert">{error}</p>}
      {failedCount > 0 && left > 0 && <button type="button" className="vx-btn ghost" disabled={!!pending || finishing} onClick={() => Object.entries(failed).forEach(([key, choice]) => select(key, choice))}>Thử lưu lại đáp án</button>}
      {confirm && (
        <div className="vx-card" role="alert">
          <strong>{answered === entries.length ? "Xác nhận nộp bài" : `Bạn còn ${entries.length - answered} câu chưa trả lời`}</strong>
          {failedCount > 0 && <p>Các đáp án chưa lưu có thể bị bỏ qua khi chấm điểm.</p>}
          <div className="vx-row mt-3"><button type="button" className="vx-btn" onClick={submit}>Xác nhận nộp</button><button type="button" className="vx-btn ghost" onClick={() => setConfirm(false)}>Tiếp tục làm bài</button></div>
        </div>
      )}
      <div className="vx-card learn-exam-bar">
        <button className="vx-btn ghost sm" type="button" disabled={gIndex === 0} onClick={() => navigate(gIndex - 1)}><ArrowLeft size={16} /> Bài trước</button>
        <div className="learn-exam-where">
          <h2 ref={questionHeading} tabIndex={-1}>{group.part === group.set.title ? group.part : `${group.part} · ${group.set.title}`}</h2>
          <small className="vx-muted">Bài {gIndex + 1}/{numbered.length} · câu {group.items[0].number}–{group.items[group.items.length - 1].number}</small>
        </div>
        <button className="vx-btn ghost sm" type="button" disabled={gIndex >= numbered.length - 1} onClick={() => navigate(gIndex + 1)}>Bài tiếp <ArrowRight size={16} /></button>
      </div>
      <div className={`learn-split ${hasMedia ? "" : "single"}`}>
        {hasMedia && <section key={`m${gIndex}`} className="learn-pane learn-pane-media" aria-label="Đoạn văn hoặc bài nghe" tabIndex={0}><SetMedia key={group.mediaKey} set={group.set} /></section>}
        <section key={`q${gIndex}`} className="learn-pane learn-pane-questions" aria-label="Câu hỏi">
          {group.items.map(({ key, question, number }) => (
            <article key={key} id={`q-${key}`} className="vx-card">
              <div className="vx-row"><h3 className="grow">Câu {number}. {question.q}</h3>
                <button className="vx-btn ghost sm" type="button" aria-pressed={!!marked[key]} onClick={() => setMarked({ ...marked, [key]: !marked[key] })}><Flag size={16} /> {marked[key] ? "Bỏ đánh dấu" : "Đánh dấu"}</button></div>
              {question.options.map((option, i) => <button key={i} type="button" className={`vx-opt ${picked[key] === i ? "sel" : ""}`} aria-pressed={picked[key] === i} disabled={finishing || left === 0} onClick={() => select(key, i)}><b>{"ABCDEF"[i]}.</b>{option}</button>)}
            </article>
          ))}
          <div className="learn-exam-controls">
            <button className="vx-btn ghost sm" type="button" disabled={gIndex === 0} onClick={() => navigate(gIndex - 1)}><ArrowLeft size={16} /> Bài trước</button>
            <button className="vx-btn ghost sm" type="button" disabled={gIndex >= numbered.length - 1} onClick={() => navigate(gIndex + 1)}>Bài tiếp <ArrowRight size={16} /></button>
          </div>
        </section>
      </div>
      <section className="vx-card learn-exam-index">
        <h2>Danh sách câu</h2>
        <div className="learn-question-grid">
          {entries.map(({ key, number, group: g }) => <button type="button" key={key} aria-current={group.items.some((it) => it.key === key) ? "step" : undefined} className={picked[key] === undefined ? "" : "answered"} aria-label={`Câu ${number}, ${picked[key] === undefined ? "chưa trả lời" : "đã trả lời"}${marked[key] ? ", đã đánh dấu" : ""}`} onClick={() => navigate(g, key)}>{number}{marked[key] && <Flag size={10} aria-hidden />}</button>)}
        </div>
      </section>
    </>
  );
}

export function ExamRunner({ initial, plan }: { initial: ExamView | null; plan: { minutes: number; parts: { title: string; questions: number }[] } | null }) {
  const [session, setSession] = useState(initial);
  const [result, setResult] = useState<Saved | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function begin() {
    setBusy(true);
    setError("");
    try {
      const next = await startExam();
      if (next.ok) { setSession(next.session); setResult(null); }
      else setError(next.error);
    } catch { setError("Chưa bắt đầu được lượt thi. Vui lòng thử lại."); }
    finally { setBusy(false); }
  }
  if (result) return <AssessmentResult detail={result.detail} actions={<><Link className="vx-btn ghost" href={`/hoc/ket-qua/${result.id}`}>Kết quả đã lưu</Link>{plan && <button type="button" className="vx-btn" onClick={() => { setResult(null); setSession(null); }}>Thi lại</button>}</>} />;
  if (session) return <ExamInProgress session={session} onDone={setResult} />;
  if (!plan) return <div className="ui-empty"><b>Chưa có đề thi khả dụng</b><Link href="/hoc" className="vx-btn ghost">Về trang học tập</Link></div>;
  return (
    <div className="vx-card learn-exam-intro">
      <h2>Cấu trúc đề thi</h2>
      <p className="vx-muted">{plan.minutes} phút · {plan.parts.reduce((n, p) => n + p.questions, 0)} câu hỏi</p>
      <div className="ui-list">
        {plan.parts.map((part, i) => <div key={i} className="ui-row"><b className="grow">{part.title}</b><span className="vx-muted">{part.questions} câu</span></div>)}
      </div>
      <p>Đáp án được lưu trong lúc làm. Bạn có thể tải lại trang và tiếp tục trong thời gian còn lại. Hệ thống chấm các đáp án đã lưu khi hết giờ.</p>
      {error && <p className="vx-danger" role="alert">{error}</p>}
      <button type="button" className="vx-btn" disabled={busy} onClick={begin}>{busy ? "Đang mở đề…" : "Bắt đầu làm bài"}</button>
    </div>
  );
}
