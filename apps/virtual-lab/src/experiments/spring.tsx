import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { springPeriod, springStretch } from "./models-physics";
import { useRaf } from "./use-raf";

const C = contentOf("con-lac-lo-xo");
const G = 9.8;
const W = 520, H = 400, CXS = 200, TOP = 24, PXM = 110, L0 = 0.4;

export function SpringLab() {
  const { t } = useLang();
  const [m, setM] = useState(0.5);
  const [k, setK] = useState(20);
  const [amp, setAmp] = useState(15);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [0.6, 0.8, 1.0, 1.5][Math.floor(Math.random() * 4)]);
  const omega = Math.sqrt(k / m);
  const ext = springStretch(m, k, G);
  const sim = useRef({ t: 0, prev: 0, lastCross: -1, period: 0 });
  const [view, setView] = useState({ x: amp / 100, t: 0 });
  const [period, setPeriod] = useState(0);

  const [key, setKey] = useState("");
  const kk = `${m}|${k}|${amp}`;
  if (kk !== key) {
    setKey(kk);
    sim.current = { t: 0, prev: 0, lastCross: -1, period: 0 };
    setView({ x: amp / 100, t: 0 });
    setPeriod(0);
  }

  useRaf((dt) => {
    const s = sim.current;
    s.t += dt;
    // x(t) = A cos(ωt): đo chu kỳ bằng hai lần liên tiếp qua vị trí cân bằng theo chiều xuống
    const x = (amp / 100) * Math.cos(omega * s.t);
    const prevX = (amp / 100) * Math.cos(omega * (s.t - dt));
    if (prevX > 0 && x <= 0) {
      const cross = s.t - dt + (dt * prevX) / (prevX - x);
      if (s.lastCross >= 0) {
        s.period = cross - s.lastCross;
        setPeriod(s.period);
      }
      s.lastCross = cross;
    }
    setView({ x, t: s.t });
  }, running);

  // x > 0: lệch xuống
  const bodyY = TOP + (L0 + ext + view.x) * PXM;
  const coils = 14;
  const sx0 = TOP, sx1 = bodyY - 2;
  const pts: string[] = [`${CXS},${sx0}`, `${CXS},${sx0 + 8}`];
  for (let i = 0; i < coils; i++) {
    const y = sx0 + 8 + ((i + 0.5) / coils) * (sx1 - sx0 - 16);
    pts.push(`${CXS + (i % 2 ? -16 : 16)},${y}`);
  }
  pts.push(`${CXS},${sx1 - 8}`, `${CXS},${sx1}`);
  const bw = 40 + m * 16;
  const eqY = TOP + (L0 + ext) * PXM;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "m", label: t("Khối lượng m (kg)", "Mass m (kg)"), digits: 2 },
        { key: "k", label: t("Độ cứng k (N/m)", "Spring constant k (N/m)"), digits: 0 },
        { key: "A", label: t("Biên độ A (cm)", "Amplitude A (cm)"), digits: 0 },
        { key: "ext", label: t("Độ giãn tĩnh Δx (m)", "Static stretch Δx (m)"), digits: 3 },
        { key: "T", label: t("Chu kỳ đo T (s)", "Measured period T (s)"), digits: 3 },
      ]}
      snapshot={() => (period > 0 ? { m, k, A: amp, ext, T: period } : null)}
      needed={5}
      challenge={{
        text: b(`Chọn m và k để chu kỳ dao động T ≈ ${target.toFixed(1)} s (sai số 0,05 s). Đợi đồng hồ đo xong một chu kỳ.`, `Choose m and k so the period is T ≈ ${target.toFixed(1)} s (±0.05 s). Wait for the clock to measure one period.`),
        done: period > 0 && Math.abs(period - target) <= 0.05,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Con lắc lò xo", "Spring-mass oscillator")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={CXS - 70} y={TOP - 14} width={140} height={10} rx={3} className="v-tower" />
              <line x1={CXS + 80} x2={CXS + 150} y1={eqY} y2={eqY} className="ph-muted" strokeDasharray="5 4" />
              <text x={CXS + 156} y={eqY + 4} className="ph-sub">{t("vị trí cân bằng", "equilibrium")}</text>
              <polyline points={pts.join(" ")} fill="none" stroke="var(--text)" strokeWidth={3} strokeLinejoin="round" />
              <rect x={CXS - bw / 2} y={bodyY} width={bw} height={34} rx={4} className="ph-block" />
              <text x={CXS} y={bodyY + 22} textAnchor="middle" className="ph-label">{m} kg</text>
              <line x1={CXS + 100} x2={CXS + 100} y1={TOP} y2={TOP + (L0 + ext) * PXM} className="ph-line" />
              <text x={CXS + 108} y={TOP + ((L0 + ext) * PXM) / 2} className="ph-sub">{t("chiều dài lò xo", "spring length")}</text>
              <text x={20} y={H - 16} className="ph-label">F = kΔx = {(k * ext).toFixed(2)} N · Δx = {ext.toFixed(3)} m</text>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Thời gian", "Time")}</span><b>{view.t.toFixed(1)} s</b></div>
            <div><span>{t("Chu kỳ đo được", "Measured period")}</span><b>{period > 0 ? `${period.toFixed(3)} s` : t("đang đo…", "measuring…")}</b></div>
            <div><span>{t("Lý thuyết 2π√(m/k)", "Theory 2π√(m/k)")}</span><b>{springPeriod(m, k).toFixed(3)} s</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Khối lượng m", "Mass m")} unit="kg" value={m} min={0.1} max={2} step={0.1} digits={1} onChange={setM} />
          <Slider label={t("Độ cứng lò xo k", "Spring constant k")} unit="N/m" value={k} min={10} max={50} step={2} onChange={setK} />
          <Slider label={t("Biên độ A", "Amplitude A")} unit="cm" value={amp} min={5} max={30} step={1} onChange={setAmp} />
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
        </>
      }
    />
  );
}
