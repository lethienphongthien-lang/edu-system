import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { flight, positionAt } from "./models";

const PLANETS = [
  { name: "Trái Đất", en: "Earth", g: 9.8, sky: ["#bfdbfe", "#eff6ff"] },
  { name: "Mặt Trăng", en: "Moon", g: 1.62, sky: ["#0f172a", "#334155"] },
  { name: "Sao Hỏa", en: "Mars", g: 3.71, sky: ["#fdba74", "#fff7ed"] },
  { name: "Sao Mộc", en: "Jupiter", g: 24.8, sky: ["#fcd34d", "#fffbeb"] },
];
const W = 680;
const H = 360;
const PAD = 40;

const C = contentOf("nem-xien");

export function Projectile() {
  const { t } = useLang();
  const [v0, setV0] = useState(20);
  const [deg, setDeg] = useState(45);
  const [h0, setH0] = useState(0);
  const [planet, setPlanet] = useState(0);
  const [target] = useState(() => 25 + Math.round(Math.random() * 40));
  const g = PLANETS[planet].g;
  const f = flight(v0, deg, h0, g);
  const [tm, setTm] = useState(f.time);
  const [running, setRunning] = useState(false);
  const [trail, setTrail] = useState<[number, number][][]>([]);
  const raf = useRef(0);

  useEffect(() => {
    setRunning(false);
    setTm(flight(v0, deg, h0, g).time);
  }, [v0, deg, h0, g]);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const tick = (now: number) => {
      const el = (now - start) / 1000;
      if (el >= f.time) {
        setTm(f.time);
        setRunning(false);
        return;
      }
      setTm(el);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [running, f.time]);

  const worldX = Math.max(20, f.range * 1.12, target * 1.12);
  const worldY = Math.max(8, f.maxHeight * 1.2);
  const scale = Math.min((W - 2 * PAD) / worldX, (H - 2 * PAD) / worldY);
  const px = (x: number) => PAD + x * scale;
  const py = (y: number) => H - PAD - y * scale;
  const curve = (ff = f, hh = h0, gg = g) => Array.from({ length: 61 }, (_, i) => positionAt(ff, hh, gg, (ff.time * i) / 60));
  const path = curve().map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  const [bx, by] = positionAt(f, h0, g, tm);
  const step = worldX > 90 ? 20 : worldX > 45 ? 10 : 5;
  const sky = PLANETS[planet].sky;
  const hit = Math.abs(f.range - target) <= 2;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "v0", label: t("v₀ (m/s)", "v₀ (m/s)"), digits: 0 },
        { key: "deg", label: t("θ (°)", "θ (°)"), digits: 0 },
        { key: "h0", label: t("h₀ (m)", "h₀ (m)"), digits: 0 },
        { key: "g", label: t("g (m/s²)", "g (m/s²)"), digits: 2 },
        { key: "range", label: t("Tầm xa R (m)", "Range R (m)"), digits: 1, primary: true },
        { key: "maxH", label: t("Cao nhất H (m)", "Max height H (m)"), digits: 1 },
        { key: "time", label: t("Thời gian T (s)", "Time T (s)"), digits: 2 },
      ]}
      snapshot={() => ({ v0, deg, h0, g, range: f.range, maxH: f.maxHeight, time: f.time })}
      needed={5}
      challenge={{ text: b(`Đặt thông số để bóng rơi trúng mục tiêu ở ${target} m (sai số ±2 m).`, `Choose settings so the ball lands on the target at ${target} m (±2 m).`), done: hit }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Quỹ đạo quả bóng", "Ball trajectory")}>
              <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={sky[0]} />
                  <stop offset="1" stopColor={sky[1]} />
                </linearGradient>
              </defs>
              <rect width={W} height={H} fill="url(#sky)" />
              {Array.from({ length: Math.floor(worldX / step) + 1 }, (_, i) => i * step).map((x) => (
                <g key={x}>
                  <line x1={px(x)} x2={px(x)} y1={14} y2={H - PAD} className="v-grid" />
                  <text x={px(x)} y={H - PAD + 18} textAnchor="middle" className="v-tick">{x} m</text>
                </g>
              ))}
              <rect x={0} y={H - PAD} width={W} height={PAD} className="v-ground" />
              {h0 > 0 && <rect x={px(0) - 12} y={py(h0)} width={12} height={h0 * scale} className="v-tower" />}
              <g transform={`translate(${px(target)} ${H - PAD})`}>
                <line y1={0} y2={-34} stroke="#ef4444" strokeWidth={2.5} />
                <path d="M0 -34 L22 -27 L0 -20 Z" fill="#ef4444" />
              </g>
              {trail.map((tr, i) => (
                <polyline key={i} points={tr.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} className="v-old" />
              ))}
              <polyline points={path} className="v-traj" />
              <circle cx={px(bx)} cy={py(by)} r={9} className="v-ball" />
              <line x1={px(0)} y1={py(h0)} x2={px(0) + Math.cos((deg * Math.PI) / 180) * 46} y2={py(h0) - Math.sin((deg * Math.PI) / 180) * 46} className="v-aim" />
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Tầm xa", "Range")}</span><b>{f.range.toFixed(1)} m</b></div>
            <div><span>{t("Độ cao max", "Max height")}</span><b>{f.maxHeight.toFixed(1)} m</b></div>
            <div><span>{t("Thời gian bay", "Flight time")}</span><b>{f.time.toFixed(2)} s</b></div>
            <div><span>{t("v ngang", "Horizontal v")}</span><b>{f.vx.toFixed(1)} m/s</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Tốc độ ném v₀", "Launch speed v₀")} unit="m/s" value={v0} min={5} max={40} onChange={setV0} />
          <Slider label={t("Góc ném θ", "Launch angle θ")} unit="°" value={deg} min={5} max={85} onChange={setDeg} />
          <Slider label={t("Độ cao ban đầu h₀", "Initial height h₀")} unit="m" value={h0} min={0} max={50} onChange={setH0} />
          <label className="field">
            <span className="field-head"><span>{t("Hành tinh", "Planet")}</span><output>g = {g}</output></span>
            <select value={planet} onChange={(e) => setPlanet(Number(e.target.value))}>
              {PLANETS.map((p, i) => <option key={p.name} value={i}>{t(p.name, p.en)}</option>)}
            </select>
          </label>
          <div className="btn-row">
            <button className="btn primary" onClick={() => { setTrail((tr) => [...tr.slice(-3), curve()]); setTm(0); setRunning(true); }}>
              <Icon name="play" size={15} /> {t("Thả bóng", "Launch")}
            </button>
            <button className="btn ghost" onClick={() => setTrail([])}>{t("Xóa vết", "Clear trails")}</button>
          </div>
        </>
      }
    />
  );
}
