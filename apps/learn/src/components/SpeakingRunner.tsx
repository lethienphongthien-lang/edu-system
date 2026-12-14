"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Mic, Square } from "lucide-react";
import type { SpeakingTask } from "@/content/types";

type Phase = "idle" | "request" | "prep" | "rec" | "done";

function Task({ t }: { t: SpeakingTask }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [url, setUrl] = useState("");
  const [extension, setExtension] = useState("webm");
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const rec = recorder.current;
      if (rec) {
        rec.ondataavailable = rec.onstop = rec.onerror = null;
        if (rec.state !== "inactive") rec.stop();
      }
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const stop = useCallback(() => {
    setDeadline(null);
    const rec = recorder.current;
    if (rec?.state === "recording") rec.stop();
  }, []);

  const record = useCallback(() => {
    const rec = recorder.current;
    if (!rec || rec.state !== "inactive") return;
    try {
      rec.start();
      setLeft(t.speakSeconds);
      setDeadline(Date.now() + t.speakSeconds * 1000);
      setPhase("rec");
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      setDeadline(null);
      setError("Không bắt đầu được bản ghi. Hãy thử lại.");
      setPhase("idle");
    }
  }, [t.speakSeconds]);

  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) {
        window.clearInterval(timer);
        if (phase === "prep") record();
        if (phase === "rec") stop();
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [deadline, phase, record, stop]);

  async function begin() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Trình duyệt này chưa hỗ trợ ghi âm. Hãy mở trang bằng HTTPS hoặc localhost trên trình duyệt có hỗ trợ micro.");
      return;
    }
    setPhase("request");
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { mic.getTracks().forEach((track) => track.stop()); return; }
      stream.current = mic;
      const rec = new MediaRecorder(mic);
      const chunks: Blob[] = [];
      rec.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      rec.onstop = () => {
        mic.getTracks().forEach((track) => track.stop());
        if (!alive.current) return;
        setDeadline(null);
        if (chunks.length) {
          setUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
          setExtension(rec.mimeType.includes("mp4") ? "m4a" : rec.mimeType.includes("ogg") ? "ogg" : "webm");
        } else setError("Bản ghi trống. Hãy kiểm tra micro rồi thử lại.");
        setPhase("done");
      };
      rec.onerror = () => {
        if (alive.current) setError("Ghi âm bị gián đoạn. Hãy kiểm tra micro và thử lại.");
      };
      recorder.current = rec;
      setUrl("");
      if (t.prepSeconds > 0) {
        setLeft(t.prepSeconds);
        setDeadline(Date.now() + t.prepSeconds * 1000);
        setPhase("prep");
      } else record();
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (alive.current) { setError("Không truy cập được micro. Hãy kiểm tra quyền và kết nối của micro."); setPhase("idle"); }
    }
  }

  function cancelPrep() {
    stream.current?.getTracks().forEach((track) => track.stop());
    setDeadline(null);
    setPhase("idle");
  }

  return (
    <div className="vx-card">
      <h2>{t.title}</h2>
      <p className="learn-preserve">{t.prompt}</p>
      {t.points?.length ? <details><summary>Gợi ý nội dung</summary><ul>{t.points.map((point) => <li key={point}>{point}</li>)}</ul></details> : null}
      <p className="vx-sm vx-muted">Chuẩn bị {t.prepSeconds} giây · Nói tối đa {t.speakSeconds} giây</p>
      <div className="vx-row">
        {(phase === "idle" || phase === "done" || phase === "request") && <button type="button" className="vx-btn" disabled={phase === "request"} onClick={begin}><Mic size={17} /> {phase === "request" ? "Đang mở micro…" : phase === "done" ? "Ghi lại" : "Bắt đầu luyện nói"}</button>}
        {phase === "prep" && <><b>Chuẩn bị · {left}s</b><button type="button" className="vx-btn" onClick={record}>Bắt đầu nói</button><button type="button" className="vx-btn ghost" onClick={cancelPrep}>Huỷ</button></>}
        {phase === "rec" && <><b className="vx-danger">Đang ghi · {left}s</b><button type="button" className="vx-btn ghost" onClick={stop}><Square size={16} /> Kết thúc</button></>}
      </div>
      {error && <p className="vx-danger" role="alert">{error}</p>}
      {url && <div className="vx-row mt-4"><audio controls src={url} className="min-w-0 max-w-full" /><a className="vx-btn ghost" href={url} download={`bai-noi-${t.id}.${extension}`}><Download size={16} /> Tải bản ghi</a></div>}
    </div>
  );
}

export function SpeakingRunner({ tasks }: { tasks: SpeakingTask[] }) {
  const [index, setIndex] = useState(0);
  const task = tasks[index];
  if (!task) return <div className="ui-empty"><b>Chưa có đề nói</b></div>;
  return (
    <>
      <nav className="ui-tabs learn-task-tabs" aria-label="Đề nói">
        {tasks.map((t, i) => <button type="button" key={t.id} aria-pressed={i === index} onClick={() => setIndex(i)}>{t.title}</button>)}
      </nav>
      <Task key={task.id} t={task} />
    </>
  );
}
