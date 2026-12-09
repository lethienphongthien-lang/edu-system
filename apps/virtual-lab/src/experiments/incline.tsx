import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { inclineAccel } from "./models-physics";
import { useRaf } from "./use-raf";

const C = contentOf("mat-phang-nghieng");
const G = 9.8;
const SLOPE = 5; // m, chiều dài đường trượt
const W = 520, H = 330, BASE = 290, RX = 490;

export function Incline() {
  const { t } = useLang();
  const [theta, setTheta] = useState(30);
  const [mu, setMu] = useState(0.2);
  const [mass, setMass] = useState(1);
  const [running, setRunning] = useState(true);
  const [measured, setMeasured] = useState<number | null>(null);
  const [target] = useState(() => [2, 3, 4, 5][Math.floor(Math.random() * 4)]);
  const sim = useRef({ s: 0, v: 0, t: 0, hold: 0 });
  const [view, setView] = useState({ s: 0, v: 0, t: 0 });
  const aTh = inclineAccel(theta, mu, G);

  const reset = () => {
    sim.current = { s: 0, v: 0, t: 0, hold: 0 };
    setView({ s: 0, v: 0, t: 0 });
    setMeasured(aTh === 0 ? 0 : null);
  };
  const [key, setKey] = useState("");
  const k = `${theta}|${mu}`;
  if (k !== key) {
    setKey(k);
    sim.current = { s: 0, v: 0, t: 0, hold: 0 };
    setView({ s: 0, v: 0, t: 0 });
    setMeasured(aTh === 0 ? 0 : null);
  }

  useRaf((dt) => {
    const m = sim.current;
    if (aTh === 0) return;
    if (m.s >= SLOPE) {
      m.hold += dt;
      if (m.hold > 1.2) {
        m.s = 0; m.v = 0; m.t = 0; m.hold = 0;
        setView({ s: 0, v: 0, t: 0 });
      }
      return;
    }
    m.v += aTh * dt;
    m.s += m.v * dt;
    m.t += dt;
    if (m.s >= SLOPE) {
      m.s = SLOPE;
      setMeasured((2 * SLOPE) / (m.t * m.t));
    }
    setView({ s: m.s, v: m.v, t: m.t });
  }, running);

  const th = (theta * Math.PI) / 180;
  const Ls = Math.min(400, 250 / Math.sin(th));
  const top = { x: RX, y: BASE - Ls * Math.sin(th) };
  const d = (view.s / SLOPE) * (Ls - 40);
  const cx = top.x - Math.cos(th) * (d + 22);
  const cy = top.y + Math.sin(th) * (d + 22);
  const bw = 20 + mass * 8;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "theta", label: t("Góc nghiêng θ (°)", "Slope angle θ (°)"), digits: 0 },
        { key: "sin", label: "sin θ", digits: 3 },
        { key: "mu", label: t("Hệ số ma sát μ", "Friction coeff. μ"), digits: 2 },
        { key: "mass", label: t("Khối lượng m (kg)", "Mass m (kg)"), digits: 1 },
        { key: "a", label: t("Gia tốc đo a (m/s²)", "Measured a (m/s²)"), digits: 3 },
      ]}
      snapshot={() => (measured === null ? null : { theta, sin: Math.sin(th), mu, mass, a: measured })}
      needed={5}
      challenge={{
        text: b(`Chỉnh góc nghiêng và ma sát để vật trượt với gia tốc a ≈ ${target} m/s² (sai số 0,3). Đợi vật chạm chân dốc để có số đo.`, `Adjust the angle and friction so the block slides with a ≈ ${target} m/s² (±0.3). Wait until it reaches the bottom to get a reading.`),
        done: measured !== null && Math.abs(measured - target) <= 0.3,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Mặt phẳng nghiêng", "Inclined plane")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={0} y={BASE} width={W} height={H - BASE} className="v-ground" />
              <polygon points={`${RX - Ls * Math.cos(th)},${BASE} ${RX},${BASE} ${top.x},${top.y}`} className="ph-solid" opacity={0.55} />
              <path d={`M ${RX - Ls * Math.cos(th) + 60} ${BASE} A 60 60 0 0 0 ${RX - Ls * Math.cos(th) + 60 * Math.cos(th)} ${BASE - 60 * Math.sin(th)}`} className="ph-muted" />
              <text x={RX - Ls * Math.cos(th) + 70} y={BASE - 8} className="ph-label">θ = {theta}°</text>
              <g transform={`translate(${cx} ${cy}) rotate(${-theta})`}>
                <rect x={-bw / 2} y={-26} width={bw} height={26} rx={3} className="ph-block" />
                <text x={0} y={-9} textAnchor="middle" className="ph-label">{mass}kg</text>
              </g>
              {aTh === 0 && <text x={20} y={30} className="ph-label">{t("Ma sát nghỉ giữ vật đứng yên (tanθ ≤ μ)", "Static friction holds the block (tanθ ≤ μ)")}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Thời gian", "Time")}</span><b>{view.t.toFixed(2)} s</b></div>
            <div><span>{t("Vận tốc", "Speed")}</span><b>{view.v.toFixed(2)} m/s</b></div>
            <div><span>{t("Gia tốc đo được", "Measured a")}</span><b>{measured === null ? t("đang đo…", "measuring…") : `${measured.toFixed(2)} m/s²`}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Góc nghiêng θ", "Slope angle θ")} unit="°" value={theta} min={5} max={60} onChange={setTheta} />
          <Slider label={t("Hệ số ma sát μ", "Friction coefficient μ")} value={mu} min={0} max={0.8} step={0.05} digits={2} onChange={setMu} />
          <Slider label={t("Khối lượng m", "Mass m")} unit="kg" value={mass} min={0.5} max={5} step={0.5} digits={1} onChange={(x) => { setMass(x); }} />
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
          <button className="btn ghost" onClick={reset}>{t("Thả lại từ đầu", "Release again")}</button>
        </>
      }
    />
  );
}
