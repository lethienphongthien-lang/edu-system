"use client";
import { useState, useTransition } from "react";
import type { Result } from "@/actions/teacher";

type Init = { name: string; tagline: string; color: string; grading: { scale: number; step: number; belowLabel: string; levels: { min: number; label: string }[] }; exam: { minutes: number; modules: string[] } | null };
type Props = { init: Init; quizModules: { id: string; title: string; visible: boolean; has_items: boolean }[]; save: (input: { name: string; tagline: string; color: string; grading: unknown; exam: { enabled: boolean; minutes: number; modules: string[] } }) => Promise<Result> };

export function SubjectSettings({ init, quizModules, save }: Props) {
  const [name, setName] = useState(init.name);
  const [tagline, setTagline] = useState(init.tagline);
  const [color, setColor] = useState(init.color);
  const [scale, setScale] = useState(init.grading.scale);
  const [step, setStep] = useState(init.grading.step);
  const [below, setBelow] = useState(init.grading.belowLabel);
  const [levels, setLevels] = useState(init.grading.levels.map((l) => `${l.min}:${l.label}`).join("\n"));
  const [examOn, setExamOn] = useState(!!init.exam);
  const [minutes, setMinutes] = useState(init.exam?.minutes ?? 30);
  const [mods, setMods] = useState<string[]>(init.exam?.modules ?? []);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = () => start(async () => {
    const parsed = levels.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(":"); return { min: Number(l.slice(0, i)), label: l.slice(i + 1).trim() }; });
    const r = await save({ name, tagline, color, grading: { scale, step, belowLabel: below, levels: parsed }, exam: { enabled: examOn, minutes, modules: mods } });
    setMsg(r.ok ? { ok: true, t: "Đã lưu cài đặt." } : { ok: false, t: r.error });
  });
  const levelRows = Math.max(3, levels.split("\n").length + 1);
  return (
    <div className="vx-card vx-form">
      <h4 className="sec">Thông tin chung</h4>
      <div className="two">
        <label className="fld"><span className="lbl">Tên môn</span><input className="vx-input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="fld"><span className="lbl">Màu chủ đạo</span><input className="vx-input" type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
      </div>
      <label className="fld"><span className="lbl">Giới thiệu ngắn</span><input className="vx-input" value={tagline} onChange={(e) => setTagline(e.target.value)} /></label>

      <h4 className="sec">Thang điểm</h4>
      <div className="two">
        <label className="fld"><span className="lbl">Điểm tối đa</span><input className="vx-input" type="number" min={1} value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label>
        <label className="fld"><span className="lbl">Làm tròn theo bước</span><input className="vx-input" type="number" step="0.25" min={0.05} value={step} onChange={(e) => setStep(Number(e.target.value))} /></label>
      </div>
      <div className="two">
        <label className="fld"><span className="lbl">Xếp loại / bậc năng lực</span><span className="hint">Mỗi dòng một bậc, dạng <code>điểm tối thiểu:tên</code>, ví dụ <code>6:B2</code></span>
          <textarea className="vx-textarea" rows={levelRows} value={levels} onChange={(e) => setLevels(e.target.value)} style={{ marginTop: ".35rem" }} /></label>
        <label className="fld"><span className="lbl">Tên khi thấp hơn mọi bậc</span><span className="hint">Hiện khi điểm chưa đạt bậc thấp nhất</span>
          <input className="vx-input" value={below} onChange={(e) => setBelow(e.target.value)} style={{ marginTop: ".35rem" }} /></label>
      </div>

      <h4 className="sec">Phòng thi thử</h4>
      <label className="vx-row" style={{ gap: ".5rem", flexWrap: "nowrap" }}><input type="checkbox" checked={examOn} onChange={(e) => setExamOn(e.target.checked)} /> Bật phòng thi thử (ghép các mô-đun trắc nghiệm, có đồng hồ)</label>
      {examOn && (
        <div className="two">
          <label className="fld"><span className="lbl">Thời gian làm bài (phút)</span><input className="vx-input" type="number" min={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
          <div className="fld"><span className="lbl">Mô-đun trong đề thi</span><p className="vx-sm vx-muted">Đề thi chỉ dùng các mô-đun đang hiện và có câu hỏi.</p>
            {quizModules.length === 0 ? <span className="hint">Chưa có mô-đun trắc nghiệm nào.</span> : quizModules.map((m) => (
              <label key={m.id} className="vx-row" style={{ margin: ".3rem 0", gap: ".5rem", flexWrap: "nowrap" }}>
                <input type="checkbox" checked={mods.includes(m.id)} onChange={(e) => setMods(e.target.checked ? [...mods, m.id] : mods.filter((x) => x !== m.id))} /> <span>{m.title}{!m.visible ? <small className="vx-muted"> · Đang ẩn</small> : !m.has_items ? <small className="vx-muted"> · Chưa có đề</small> : null}</span>
              </label>
            ))}</div>
        </div>
      )}

      <div className="vx-row" style={{ paddingTop: ".25rem" }}>
        <button type="button" className="vx-btn" disabled={pending} onClick={submit}>{pending ? "Đang lưu…" : "Lưu cài đặt"}</button>
        {msg && <span role="status" className={msg.ok ? "vx-ok" : ""} style={msg.ok ? undefined : { color: "#dc2626", fontWeight: 600 }}>{msg.t}</span>}
      </div>
    </div>
  );
}
