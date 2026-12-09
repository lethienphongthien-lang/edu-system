import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { collide1D, kinetic, momentum } from "./models-physics";
import { useRaf } from "./use-raf";

const C = contentOf("va-cham");
const W = 520, H = 250, PX = 38, X1 = 2, X2 = 9, TRACK = 13;
const wOf = (m: number) => 44 + m * 10; // px

export function Collision() {
  const { t } = useLang();
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(1);
  const [v1, setV1] = useState(3);
  const [v2, setV2] = useState(0);
  const [e, setE] = useState(1);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [1, 2, 3][Math.floor(Math.random() * 3)]);
  const sim = useRef({ x1: X1, x2: X2, u1: v1, u2: v2, hit: false, t: 0 });
  const [view, setView] = useState({ x1: X1, x2: X2, hit: false });
  const [after, setAfter] = useState<[number, number] | null>(null);

  const restart = (a = v1, c = v2) => {
    sim.current = { x1: X1, x2: X2, u1: a, u2: c, hit: false, t: 0 };
    setView({ x1: X1, x2: X2, hit: false });
    setAfter(null);
  };
  const [key, setKey] = useState("");
  const k = `${m1}|${m2}|${v1}|${v2}|${e}`;
  if (k !== key) {
    setKey(k);
    restart();
  }

  useRaf((dt) => {
    const s = sim.current;
    s.t += dt;
    s.x1 += s.u1 * dt;
    s.x2 += s.u2 * dt;
    const half = (wOf(m1) + wOf(m2)) / 2 / PX;
    if (!s.hit && s.x2 - s.x1 <= half && s.u1 > s.u2) {
      const [a, c] = collide1D(m1, m2, s.u1, s.u2, e);
      s.u1 = a; s.u2 = c; s.hit = true;
      s.x1 = s.x2 - half - 0.001;
      setAfter([a, c]);
    }
    if (s.t > 7 || s.x1 < -2 || s.x2 > TRACK + 2) {
      s.x1 = X1; s.x2 = X2; s.u1 = v1; s.u2 = v2; s.hit = false; s.t = 0;
      return;
    }
    setView({ x1: s.x1, x2: s.x2, hit: s.hit });
  }, running);

  const pb = momentum(m1, m2, v1, v2);
  const kb = kinetic(m1, m2, v1, v2);
  const pa = after ? momentum(m1, m2, after[0], after[1]) : null;
  const ka = after ? kinetic(m1, m2, after[0], after[1]) : null;
  const loss = ka !== null ? (1 - ka / (kb || 1)) * 100 : null;
  const noHit = v1 <= v2;

  const cart = (x: number, m: number, fill: string, label: string) => {
    const w = wOf(m);
    return (
      <g transform={`translate(${20 + x * PX - w / 2} 0)`}>
        <rect x={0} y={118} width={w} height={36} rx={5} fill={fill} stroke="var(--text)" strokeWidth={2} opacity={0.9} />
        <circle cx={9} cy={160} r={7} className="ph-solid" />
        <circle cx={w - 9} cy={160} r={7} className="ph-solid" />
        <text x={w / 2} y={141} textAnchor="middle" className="ph-label" fill="#fff" style={{ fill: "#fff" }}>{m}kg</text>
      </g>
    );
  };

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "m1", label: t("Khối lượng m₁ (kg)", "Mass m₁ (kg)"), digits: 1 },
        { key: "m2", label: t("Khối lượng m₂ (kg)", "Mass m₂ (kg)"), digits: 1 },
        { key: "e", label: t("Hệ số hồi phục e", "Restitution e"), digits: 2 },
        { key: "pb", label: t("p trước (kg·m/s)", "p before (kg·m/s)"), digits: 2 },
        { key: "pa", label: t("p sau (kg·m/s)", "p after (kg·m/s)"), digits: 2 },
        { key: "kb", label: t("Động năng trước (J)", "KE before (J)"), digits: 2 },
        { key: "ka", label: t("Động năng sau (J)", "KE after (J)"), digits: 2 },
      ]}
      snapshot={() => (pa === null || ka === null ? null : { m1, m2, e, pb, pa, kb, ka })}
      needed={5}
      challenge={{
        text: b(`Chỉnh e (và các đại lượng khác) để mất đúng khoảng ${target * 20}% động năng sau va chạm (sai số 5%).`, `Tune e (and the other values) so about ${target * 20}% of the kinetic energy is lost (±5%).`),
        done: loss !== null && Math.abs(loss - target * 20) <= 5,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Hai xe va chạm", "Two carts colliding")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={0} y={168} width={W} height={H - 168} className="v-ground" />
              {cart(view.x1, m1, "var(--accent)", "m₁")}
              {cart(view.x2, m2, "var(--muted)", "m₂")}
              <text x={20} y={30} className="ph-label">p = {(pa ?? pb).toFixed(2)} kg·m/s</text>
              {view.hit && <text x={W - 20} y={30} textAnchor="end" className="ph-label">{t("Sau va chạm", "After collision")}</text>}
              {noHit && <text x={20} y={210} className="ph-sub">{t("Cần v₁ > v₂ để xe 1 đuổi kịp xe 2.", "Need v₁ > v₂ for cart 1 to catch cart 2.")}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("p trước → sau", "p before → after")}</span><b>{pb.toFixed(1)} → {pa === null ? "…" : pa.toFixed(1)}</b></div>
            <div><span>{t("Động năng trước → sau", "KE before → after")}</span><b>{kb.toFixed(1)} → {ka === null ? "…" : ka.toFixed(1)} J</b></div>
            <div><span>{t("Động năng mất", "KE lost")}</span><b>{loss === null ? "…" : `${loss.toFixed(0)}%`}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Khối lượng m₁", "Mass m₁")} unit="kg" value={m1} min={0.5} max={5} step={0.5} digits={1} onChange={setM1} />
          <Slider label={t("Khối lượng m₂", "Mass m₂")} unit="kg" value={m2} min={0.5} max={5} step={0.5} digits={1} onChange={setM2} />
          <Slider label={t("Vận tốc v₁", "Velocity v₁")} unit="m/s" value={v1} min={0} max={6} step={0.5} digits={1} onChange={setV1} />
          <Slider label={t("Vận tốc v₂", "Velocity v₂")} unit="m/s" value={v2} min={-4} max={3} step={0.5} digits={1} onChange={setV2} />
          <Slider label={t("Hệ số hồi phục e (0 = mềm, 1 = đàn hồi)", "Restitution e (0 = sticky, 1 = elastic)")} value={e} min={0} max={1} step={0.1} digits={1} onChange={setE} />
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
          <button className="btn ghost" onClick={() => restart()}>{t("Chạy lại", "Restart")}</button>
        </>
      }
    />
  );
}
