import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Icon } from "../components/Icons";
import { Segmented, Slider } from "../components/Slider";

interface P { x: number; y: number; vx: number; vy: number; flash: number }

const BW = 360;
const BH = 240;
const R = 5;
const WINDOW = 8; // giây mô phỏng dùng để đo tốc độ
const SPEEDUP = 3;


function spawn(n: number, speed: number): P[] {
  return Array.from({ length: n }, () => {
    const a = Math.random() * Math.PI * 2;
    return { x: R + Math.random() * (BW - 2 * R), y: R + Math.random() * (BH - 2 * R), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, flash: 0 };
  });
}

const C = contentOf("toc-do-phan-ung");

export function ReactionRate() {
  const { t } = useLang();
  const [temp, setTemp] = useState(400);
  const [n, setN] = useState(30);
  const [ea, setEa] = useState(105);
  const [running, setRunning] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef({ ps: [] as P[], t: 0, hits: [] as number[] });
  const [rate, setRate] = useState<{ value: number; elapsed: number }>({ value: 0, elapsed: 0 });

  const speed = 80 * Math.sqrt(temp / 400);

  useEffect(() => {
    sim.current = { ps: spawn(n, speed), t: 0, hits: [] };
    setRate({ value: 0, elapsed: 0 });
  }, [temp, n, ea]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let last = performance.now();
    let id = 0;
    let shown = 0;
    const style = getComputedStyle(document.documentElement);
    const tick = (now: number) => {
      const s = sim.current;
      const frame = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (running) {
        const sub = 3;
        const dt = (frame * SPEEDUP) / sub;
        for (let k = 0; k < sub; k++) {
          s.t += dt;
          for (const p of s.ps) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < R || p.x > BW - R) { p.vx *= -1; p.x = Math.min(BW - R, Math.max(R, p.x)); }
            if (p.y < R || p.y > BH - R) { p.vy *= -1; p.y = Math.min(BH - R, Math.max(R, p.y)); }
            p.flash = Math.max(0, p.flash - dt * 3);
          }
          for (let i = 0; i < s.ps.length; i++) {
            for (let j = i + 1; j < s.ps.length; j++) {
              const a = s.ps[i], b = s.ps[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d2 = dx * dx + dy * dy;
              if (d2 >= 4 * R * R || d2 === 0) continue;
              const d = Math.sqrt(d2);
              const nx = dx / d, ny = dy / d;
              const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
              if (rel <= 0) continue;
              a.vx -= rel * nx; a.vy -= rel * ny;
              b.vx += rel * nx; b.vy += rel * ny;
              if (rel > ea) { s.hits.push(s.t); a.flash = b.flash = 1; }
            }
          }
        }
        s.hits = s.hits.filter((h) => h > s.t - WINDOW);
        const elapsed = Math.min(s.t, WINDOW);
        if (now - shown > 200) { shown = now; setRate({ value: s.hits.length / Math.max(elapsed, 0.1), elapsed }); }
      }
      ctx.clearRect(0, 0, BW, BH);
      for (const p of s.ps) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
        ctx.fillStyle = p.flash > 0 ? `rgba(249,115,22,${0.4 + 0.6 * p.flash})` : style.getPropertyValue("--accent").trim() || "#ec4899";
        ctx.fill();
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, ea]);

  const ready = rate.elapsed >= WINDOW - 0.01;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "n", label: t("Số hạt (nồng độ)", "Particles (concentration)"), digits: 0 },
        { key: "temp", label: t("Nhiệt độ (K)", "Temperature (K)"), digits: 0 },
        { key: "ea", label: t("Ngưỡng năng lượng", "Energy threshold"), digits: 0 },
        { key: "rate", label: t("Tốc độ (va chạm hiệu quả/s)", "Rate (effective collisions/s)"), digits: 2 },
      ]}
      snapshot={() => (ready ? { n, temp, ea, rate: rate.value } : null)}
      needed={5}
      stage={
        <>
          <div className="viewport canvas-wrap">
            <canvas ref={canvas} width={BW} height={BH} aria-label={t("Các hạt chuyển động và va chạm", "Moving, colliding particles")} />
          </div>
          <div className="stats">
            <div><span>{t("Tốc độ đo được", "Measured rate")}</span><b>{ready ? `${rate.value.toFixed(2)} /s` : t("đang đo…", "measuring…")}</b></div>
            <div><span>{t("Tiến trình đo", "Measuring progress")}</span><b>{Math.max(0, Math.min(rate.elapsed, WINDOW)).toFixed(1)} / {WINDOW} s</b></div>
            <div><span>{t("Cam = va chạm hiệu quả", "Orange = effective collision")}</span><b>●</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Nhiệt độ", "Temperature")} unit="K" value={temp} min={250} max={600} step={10} onChange={setTemp} />
          <Slider label={t("Số hạt (nồng độ)", "Particles (concentration)")} value={n} min={10} max={70} step={5} onChange={setN} />
          <Segmented label={t("Năng lượng hoạt hóa", "Activation energy")} value={ea} options={[{ value: 70, label: t("Thấp", "Low") }, { value: 105, label: t("Vừa", "Medium") }, { value: 140, label: t("Cao", "High") }]} onChange={setEa} />
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
        </>
      }
    />
  );
}
