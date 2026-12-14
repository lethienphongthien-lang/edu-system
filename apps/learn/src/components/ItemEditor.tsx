"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Result } from "@/actions/teacher";

type Kind = "quiz" | "writing" | "speaking" | "flashcards";
type Q = { id: string; q: string; options: string[]; answer: number; explain: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Item = Record<string, any>;

import { uid } from "@/lib/blank";

const move = <T,>(a: T[], i: number, d: number): T[] => { const j = i + d; if (j < 0 || j >= a.length) return a; const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b; };
const Lbl = ({ t, hint, children }: { t: string; hint?: string; children: React.ReactNode }) => (
  <label style={{ display: "block", margin: ".8rem 0" }}><span style={{ fontWeight: 600 }}>{t}</span>{hint && <span className="vx-sm vx-muted"> — {hint}</span>}{children}</label>
);

export function ItemEditor({ kind, initial, save, backHref, mode }: { kind: Kind; initial: Item; save: (item: unknown) => Promise<Result>; backHref: string; mode: "add" | "edit" }) {
  const router = useRouter();
  const [it, setIt] = useState<Item>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [dirty, setDirty] = useState(mode === "add");
  const [pending, start] = useTransition();
  const up = (p: Item) => { setIt((x) => ({ ...x, ...p })); setDirty(true); setMsg(null); };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => up({ [k]: e.target.value });
  const num = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => up({ [k]: Number(e.target.value) });
  const lines = (k: string) => (e: React.ChangeEvent<HTMLTextAreaElement>) => up({ [k]: e.target.value.split("\n") });

  const submit = () => start(async () => {
    const r = await save(it);
    if (!r.ok) return setMsg({ ok: false, t: r.error });
    if (mode === "add") router.push(`${backHref}?ok=them`);
    else { setMsg({ ok: true, t: "Đã lưu." }); setDirty(false); router.refresh(); }
  });

  const questions: Q[] = it.questions ?? [];
  const setQ = (k: number, p: Partial<Q>) => up({ questions: questions.map((q, i) => (i === k ? { ...q, ...p } : q)) });

  return (
    <div>
      {kind === "quiz" && (
        <>
          <div className="vx-card">
            <div className="vx-split">
              <Lbl t="Tên đề"><input className="vx-input" value={it.title} onChange={set("title")} placeholder="Ví dụ: Đề số 1" /></Lbl>
              <Lbl t="Nhãn" hint="tuỳ chọn, vd: B1"><input className="vx-input" value={it.tag ?? ""} onChange={set("tag")} /></Lbl>
            </div>
            <Lbl t="Đoạn văn" hint="tuỳ chọn, dùng cho bài đọc hiểu"><textarea className="vx-textarea" style={{ minHeight: 100 }} value={it.passage ?? ""} onChange={set("passage")} /></Lbl>
            <Lbl t="Nội dung đọc thành tiếng" hint="tuỳ chọn, dùng cho bài nghe; trình duyệt đọc bằng giọng máy">
              <textarea className="vx-textarea" style={{ minHeight: 80 }} value={it.speech?.text ?? ""} onChange={(e) => up({ speech: { lang: it.speech?.lang ?? "en-US", text: e.target.value } })} />
            </Lbl>
            {it.speech?.text && <Lbl t="Ngôn ngữ giọng đọc" hint="en-US, vi-VN, fr-FR…"><input className="vx-input" style={{ maxWidth: 160 }} value={it.speech.lang} onChange={(e) => up({ speech: { lang: e.target.value, text: it.speech.text } })} /></Lbl>}
          </div>
          <h3>Câu hỏi ({questions.length})</h3>
          {questions.map((q, k) => (
            <div key={q.id} className="vx-card">
              <div className="vx-row" style={{ justifyContent: "space-between" }}>
                <b>Câu {k + 1}</b>
                <span className="vx-row" style={{ gap: ".3rem" }}>
                  <button type="button" className="vx-btn ghost sm" disabled={k === 0} onClick={() => up({ questions: move(questions, k, -1) })} aria-label="Lên"><ArrowUp size={14} /></button>
                  <button type="button" className="vx-btn ghost sm" disabled={k === questions.length - 1} onClick={() => up({ questions: move(questions, k, 1) })} aria-label="Xuống"><ArrowDown size={14} /></button>
                  <button type="button" className="vx-btn ghost sm vx-danger" disabled={questions.length === 1} onClick={() => up({ questions: questions.filter((_, i) => i !== k) })} aria-label="Xoá câu"><Trash2 size={14} /></button>
                </span>
              </div>
              <Lbl t="Nội dung câu hỏi"><input className="vx-input" value={q.q} onChange={(e) => setQ(k, { q: e.target.value })} /></Lbl>
              <span style={{ fontWeight: 600 }}>Đáp án</span> <span className="vx-sm vx-muted">— chọn nút tròn ở đáp án đúng</span>
              {q.options.map((o, x) => (
                <div key={x} className="vx-row" style={{ margin: ".3rem 0", flexWrap: "nowrap" }}>
                  <input type="radio" name={`ans-${q.id}`} checked={q.answer === x} onChange={() => setQ(k, { answer: x })} aria-label={`Đáp án đúng là ${"ABCDEF"[x]}`} />
                  <b>{"ABCDEF"[x]}.</b>
                  <input className="vx-input" value={o} onChange={(e) => setQ(k, { options: q.options.map((y, z) => (z === x ? e.target.value : y)) })} />
                  {q.options.length > 2 && <button type="button" className="vx-btn ghost sm" aria-label="Bỏ đáp án" onClick={() => setQ(k, { options: q.options.filter((_, z) => z !== x), answer: q.answer === x ? 0 : q.answer > x ? q.answer - 1 : q.answer })}><Trash2 size={14} /></button>}
                </div>
              ))}
              {q.options.length < 6 && <button type="button" className="vx-btn ghost sm" onClick={() => setQ(k, { options: [...q.options, ""] })}>+ Thêm đáp án</button>}
              <Lbl t="Giải thích" hint="hiện cho học sinh sau khi nộp bài"><input className="vx-input" value={q.explain} onChange={(e) => setQ(k, { explain: e.target.value })} /></Lbl>
            </div>
          ))}
          <button type="button" className="vx-btn ghost" onClick={() => up({ questions: [...questions, { id: uid(), q: "", options: ["", "", "", ""], answer: 0, explain: "" }] })}><Plus size={14} /> Thêm câu hỏi</button>
        </>
      )}

      {kind === "writing" && (
        <div className="vx-card">
          <Lbl t="Tên đề"><input className="vx-input" value={it.title} onChange={set("title")} /></Lbl>
          <Lbl t="Đề bài"><textarea className="vx-textarea" style={{ minHeight: 120 }} value={it.prompt} onChange={set("prompt")} /></Lbl>
          <div className="vx-split">
            <Lbl t="Số từ tối thiểu"><input className="vx-input" type="number" min={0} value={it.minWords} onChange={num("minWords")} /></Lbl>
            <Lbl t="Thời gian (phút)"><input className="vx-input" type="number" min={1} value={it.minutes} onChange={num("minutes")} /></Lbl>
          </div>
          <Lbl t="Gợi ý cho học sinh" hint="mỗi dòng một ý"><textarea className="vx-textarea" style={{ minHeight: 90 }} value={(it.tips ?? []).join("\n")} onChange={lines("tips")} /></Lbl>
        </div>
      )}

      {kind === "speaking" && (
        <div className="vx-card">
          <Lbl t="Tên đề"><input className="vx-input" value={it.title} onChange={set("title")} /></Lbl>
          <Lbl t="Đề bài"><textarea className="vx-textarea" style={{ minHeight: 100 }} value={it.prompt} onChange={set("prompt")} /></Lbl>
          <div className="vx-split">
            <Lbl t="Thời gian chuẩn bị (giây)"><input className="vx-input" type="number" min={0} value={it.prepSeconds} onChange={num("prepSeconds")} /></Lbl>
            <Lbl t="Thời gian nói (giây)"><input className="vx-input" type="number" min={10} value={it.speakSeconds} onChange={num("speakSeconds")} /></Lbl>
          </div>
          <Lbl t="Ý gợi ý" hint="mỗi dòng một ý"><textarea className="vx-textarea" style={{ minHeight: 80 }} value={(it.points ?? []).join("\n")} onChange={lines("points")} /></Lbl>
        </div>
      )}

      {kind === "flashcards" && (
        <div className="vx-card">
          <div className="vx-split">
            <Lbl t="Mặt trước"><input className="vx-input" value={it.front} onChange={set("front")} /></Lbl>
            <Lbl t="Mặt sau"><input className="vx-input" value={it.back} onChange={set("back")} /></Lbl>
            <Lbl t="Gợi ý" hint="phiên âm… (tuỳ chọn)"><input className="vx-input" value={it.hint ?? ""} onChange={set("hint")} /></Lbl>
            <Lbl t="Ví dụ" hint="tuỳ chọn"><input className="vx-input" value={it.example ?? ""} onChange={set("example")} /></Lbl>
          </div>
        </div>
      )}

      <div className="ui-savebar">
        <span role="status" className={msg?.ok ? "vx-ok" : ""} style={msg && !msg.ok ? { color: "#dc2626", fontWeight: 600 } : undefined}>{msg?.t ?? (dirty ? "Có thay đổi chưa lưu" : "")}</span>
        <span className="vx-row">
          <button type="button" className="vx-btn ghost" onClick={() => { if (!dirty || confirm("Bỏ các thay đổi chưa lưu?")) router.push(backHref); }}>{mode === "add" ? "Huỷ" : "Quay lại"}</button>
          <button type="button" className="vx-btn" disabled={pending || !dirty} onClick={submit}>{pending ? "Đang lưu…" : mode === "add" ? "Thêm" : "Lưu thay đổi"}</button>
        </span>
      </div>
    </div>
  );
}
