import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";

const PLANETS = [
  { name: "Trái Đất", en: "Earth", g: 9.8 },
  { name: "Mặt Trăng", en: "Moon", g: 1.62 },
  { name: "Sao Hỏa", en: "Mars", g: 3.71 },
];

const C = contentOf("con-lac");

export function Pendulum() {
  const { t } = useLang();
  const [len, setLen] = useState(1);
  const [amp, setAmp] = useState(20);
  const [mass, setMass] = useState(0.5);
  const [planet, setPlanet] = useState(0);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [1.2, 1.5, 1.8, 2.2, 2.6][Math.floor(Math.random() * 5)]);
  const g = PLANETS[planet].g;

  const sim = useRef({ th: 0, w: 0, t: 0, lastCross: -1, period: 0 });
  const [view, setView] = useState({ th: 0, period: 0, t: 0 });

  useEffect(() => {
    sim.current = { th: (amp * Math.PI) / 180, w: 0, t: 0, lastCross: -1, period: 0 };
  }, [len, amp, g]);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = 0;
    const acc = (th: number) => -(g / len) * Math.sin(th);
    const tick = (now: number) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const n = 10;
      dt /= n;
      for (let i = 0; i < n; i++) {
        const prev = s.th;
        const k1t = s.w, k1w = acc(s.th);
        const k2t = s.w + (dt / 2) * k1w, k2w = acc(s.th + (dt / 2) * k1t);
        const k3t = s.w + (dt / 2) * k2w, k3w = acc(s.th + (dt / 2) * k2t);
        const k4t = s.w + dt * k3w, k4w = acc(s.th + dt * k3t);
        s.th += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
        s.w += (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
        s.t += dt;
        if (prev > 0 && s.th <= 0) {
          const cross = s.t - dt + (dt * prev) / (prev - s.th);
          if (s.lastCross >= 0) s.period = cross - s.lastCross;
          s.lastCross = cross;
        }
      }
      setView({ th: s.th, period: s.period, t: s.t });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, len, g]);

  const W = 520, H = 360, pivotX = W / 2, pivotY = 30;
  const px = len * 130;
  const bx = pivotX + px * Math.sin(view.th);
  const by = pivotY + px * Math.cos(view.th);
  const R = 10 + mass * 12;
  const measured = view.period;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "len", label: t("Chiều dài L (m)", "Length L (m)"), digits: 2 },
        { key: "mass", label: t("Khối lượng m (kg)", "Mass m (kg)"), digits: 1 },
        { key: "amp", label: t("Biên độ (°)", "Amplitude (°)"), digits: 0 },
        { key: "g", label: "g (m/s²)", digits: 2 },
        { key: "T", label: t("Chu kỳ đo T (s)", "Measured period T (s)"), digits: 3 },
      ]}
      snapshot={() => (measured > 0 ? { len, mass, amp, g, T: measured } : null)}
      needed={5}
      challenge={{ text: b(`Chọn chiều dài L để con lắc có chu kỳ T ≈ ${target.toFixed(1)} s (sai số 0,05 s). Đợi đồng hồ đo xong ít nhất một chu kỳ.`, `Choose the length L so the period is T ≈ ${target.toFixed(1)} s (±0.05 s). Wait for the clock to measure one full period.`), done: measured > 0 && Math.abs(measured - target) <= 0.05 }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Con lắc đơn", "Simple pendulum")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={pivotX - 60} y={pivotY - 14} width={120} height={10} rx={4} className="v-tower" />
              <line x1={pivotX} y1={pivotY} x2={bx} y2={by} className="v-rope" />
              <circle cx={bx} cy={by} r={R} className="v-ball" />
              <circle cx={pivotX} cy={pivotY} r={4} fill="currentColor" />
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Thời gian", "Time")}</span><b>{view.t.toFixed(1)} s</b></div>
            <div><span>{t("Chu kỳ đo được", "Measured period")}</span><b>{measured > 0 ? `${measured.toFixed(3)} s` : t("đang đo…", "measuring…")}</b></div>
            <div><span>{t("Góc hiện tại", "Current angle")}</span><b>{((view.th * 180) / Math.PI).toFixed(1)}°</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Chiều dài dây L", "String length L")} unit="m" value={len} min={0.2} max={2.4} step={0.05} digits={2} onChange={setLen} />
          <Slider label={t("Biên độ ban đầu", "Initial amplitude")} unit="°" value={amp} min={5} max={70} onChange={setAmp} />
          <Slider label={t("Khối lượng m", "Mass m")} unit="kg" value={mass} min={0.1} max={2} step={0.1} digits={1} onChange={setMass} />
          <label className="field">
            <span className="field-head"><span>{t("Hành tinh", "Planet")}</span><output>g = {g}</output></span>
            <select value={planet} onChange={(e) => setPlanet(Number(e.target.value))}>
              {PLANETS.map((p, i) => <option key={p.name} value={i}>{t(p.name, p.en)}</option>)}
            </select>
          </label>
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
        </>
      }
    />
  );
}
