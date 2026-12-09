import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { pullAccel } from "./models-physics";
import { useRaf } from "./use-raf";

const C = contentOf("dinh-luat-newton-2");
const G = 9.8;
const TRACK = 10; // m
const W = 520, H = 240, X0 = 30, PX = 46;

export function Newton2() {
  const { t } = useLang();
  const [force, setForce] = useState(10);
  const [mass, setMass] = useState(2);
  const [mu, setMu] = useState(0.1);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [1, 2, 3, 4][Math.floor(Math.random() * 4)]);
  const sim = useRef({ x: 0, v: 0, t: 0, hold: 0 });
  const [view, setView] = useState({ x: 0, v: 0, t: 0 });
  const [measured, setMeasured] = useState<number | null>(null);
  const a = pullAccel(force, mass, mu, G);

  const restart = () => {
    sim.current = { x: 0, v: 0, t: 0, hold: 0 };
    setView({ x: 0, v: 0, t: 0 });
    setMeasured(a === 0 ? 0 : null);
  };
  const [key, setKey] = useState("");
  const k = `${force}|${mass}|${mu}`;
  if (k !== key) {
    setKey(k);
    restart();
  }

  useRaf((dt) => {
    const m = sim.current;
    if (a === 0) return;
    if (m.x >= TRACK) {
      m.hold += dt;
      if (m.hold > 1) {
        m.x = 0; m.v = 0; m.t = 0; m.hold = 0;
        setView({ x: 0, v: 0, t: 0 });
      }
      return;
    }
    m.v += a * dt;
    m.x += m.v * dt;
    m.t += dt;
    if (m.t > 0.4) setMeasured(m.v / m.t);
    setView({ x: Math.min(TRACK, m.x), v: m.v, t: m.t });
  }, running);

  const cx = X0 + view.x * PX;
  const cw = 40 + mass * 6;
  const fl = Math.min(110, force * 4);
  const net = Math.max(0, force - mu * mass * G);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "F", label: t("Lực kéo F (N)", "Pulling force F (N)"), digits: 1 },
        { key: "m", label: t("Khối lượng m (kg)", "Mass m (kg)"), digits: 1 },
        { key: "mu", label: t("Hệ số ma sát μ", "Friction coeff. μ"), digits: 2 },
        { key: "a", label: t("Gia tốc đo a (m/s²)", "Measured a (m/s²)"), digits: 3 },
      ]}
      snapshot={() => (measured === null ? null : { F: force, m: mass, mu, a: measured })}
      needed={5}
      challenge={{
        text: b(`Chọn F, m, μ để xe có gia tốc a ≈ ${target} m/s² (sai số 0,2).`, `Choose F, m and μ so the cart accelerates at a ≈ ${target} m/s² (±0.2).`),
        done: measured !== null && Math.abs(measured - target) <= 0.2,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Xe chịu lực kéo", "Cart pulled by a force")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={0} y={170} width={W} height={H - 170} className="v-ground" />
              {Array.from({ length: 11 }, (_, i) => (
                <g key={i}>
                  <line x1={X0 + i * PX} x2={X0 + i * PX} y1={170} y2={178} className="ph-muted" />
                  <text x={X0 + i * PX} y={196} textAnchor="middle" className="ph-sub">{i}</text>
                </g>
              ))}
              <text x={W - 10} y={218} textAnchor="end" className="ph-sub">m</text>
              <g transform={`translate(${cx} 0)`}>
                <rect x={0} y={118} width={cw} height={38} rx={5} className="ph-block" />
                <circle cx={10} cy={162} r={8} className="ph-solid" />
                <circle cx={cw - 10} cy={162} r={8} className="ph-solid" />
                <text x={cw / 2} y={142} textAnchor="middle" className="ph-label">{mass} kg</text>
                {force > 0 && (
                  <>
                    <line x1={cw} y1={137} x2={cw + fl} y2={137} stroke="var(--accent-2)" strokeWidth={4} />
                    <polygon points={`${cw + fl + 10},137 ${cw + fl},131 ${cw + fl},143`} fill="var(--accent-2)" />
                    <text x={cw + 6} y={124} className="ph-label">F = {force} N</text>
                  </>
                )}
                {mu > 0 && (
                  <>
                    <line x1={cw / 2} y1={178} x2={cw / 2 - Math.min(80, mu * mass * G * 4)} y2={178} className="ph-line" />
                  </>
                )}
              </g>
              {mu > 0 && <text x={12} y={H - 12} className="ph-sub">{t("Lực ma sát", "Friction force")} = {(mu * mass * G).toFixed(1)} N</text>}
              {a === 0 && <text x={20} y={30} className="ph-label">{t("F nhỏ hơn ma sát: xe đứng yên", "F is below friction: the cart stays at rest")}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Hợp lực", "Net force")}</span><b>{net.toFixed(1)} N</b></div>
            <div><span>{t("Vận tốc", "Speed")}</span><b>{view.v.toFixed(2)} m/s</b></div>
            <div><span>{t("Gia tốc đo (v/t)", "Measured a (v/t)")}</span><b>{measured === null ? t("đang đo…", "measuring…") : `${measured.toFixed(2)} m/s²`}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Lực kéo F", "Pulling force F")} unit="N" value={force} min={0} max={30} step={1} onChange={setForce} />
          <Slider label={t("Khối lượng xe m", "Cart mass m")} unit="kg" value={mass} min={0.5} max={5} step={0.5} digits={1} onChange={setMass} />
          <Slider label={t("Hệ số ma sát μ", "Friction coefficient μ")} value={mu} min={0} max={0.5} step={0.05} digits={2} onChange={setMu} />
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
          <button className="btn ghost" onClick={restart}>{t("Chạy lại", "Restart")}</button>
        </>
      }
    />
  );
}
