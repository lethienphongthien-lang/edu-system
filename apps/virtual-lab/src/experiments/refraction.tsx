import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { criticalAngle, snell } from "./models-physics";

const C = contentOf("khuc-xa");
const MEDIA = [
  { vi: "Không khí", en: "Air", n: 1.0 },
  { vi: "Nước", en: "Water", n: 1.33 },
  { vi: "Thủy tinh", en: "Glass", n: 1.5 },
  { vi: "Kim cương", en: "Diamond", n: 2.42 },
];
const W = 520, H = 360, CX = 260, CY = 180, LEN = 190;
const RAD = Math.PI / 180;

export function Refraction() {
  const { t } = useLang();
  const [i1, setI1] = useState(0);
  const [i2, setI2] = useState(1);
  const [theta1, setTheta1] = useState(30);
  const [target] = useState(() => [15, 20, 25][Math.floor(Math.random() * 3)]);
  const n1 = MEDIA[i1].n, n2 = MEDIA[i2].n;
  const th2 = snell(n1, n2, theta1);
  const crit = criticalAngle(n1, n2);
  const tir = th2 === null;

  // tia tới đi từ phía trên-trái xuống tâm; pháp tuyến thẳng đứng
  const ex = (deg: number, dir: 1 | -1, side: 1 | -1) => ({ x: CX + side * LEN * Math.sin(deg * RAD), y: CY + dir * LEN * Math.cos(deg * RAD) });
  const src = ex(theta1, -1, -1);
  const refl = ex(theta1, -1, 1);
  const out = th2 === null ? null : ex(th2, 1, 1);

  const options = MEDIA.map((m, i) => ({ value: i, label: `${t(m.vi, m.en)} (${m.n.toFixed(2)})` }));

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "n1", label: t("Chiết suất n₁", "Index n₁"), digits: 2 },
        { key: "n2", label: t("Chiết suất n₂", "Index n₂"), digits: 2 },
        { key: "theta1", label: t("Góc tới θ₁ (°)", "Incident angle θ₁ (°)"), digits: 0 },
        { key: "theta2", label: t("Góc khúc xạ θ₂ (°)", "Refracted angle θ₂ (°)"), digits: 1 },
        { key: "s1", label: "sin θ₁", digits: 3 },
        { key: "s2", label: "sin θ₂", digits: 3 },
      ]}
      snapshot={() => (th2 === null ? null : { n1, n2, theta1, theta2: th2, s1: Math.sin(theta1 * RAD), s2: Math.sin(th2 * RAD) })}
      needed={5}
      challenge={{
        text: b(`Chọn cặp môi trường và góc tới để góc khúc xạ θ₂ ≈ ${target}° (sai số 1°).`, `Pick two media and an incident angle so the refracted angle θ₂ ≈ ${target}° (±1°).`),
        done: th2 !== null && Math.abs(th2 - target) <= 1,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Khúc xạ ánh sáng", "Refraction of light")}>
              <rect width={W} height={H} className="v-bg" />
              <rect x={0} y={CY} width={W} height={H - CY} fill="var(--accent)" opacity={0.12 + Math.min(0.3, (n2 - 1) * 0.2)} />
              <line x1={0} x2={W} y1={CY} y2={CY} className="ph-line" />
              <line x1={CX} x2={CX} y1={CY - 170} y2={CY + 170} className="ph-muted" strokeDasharray="5 5" />
              <text x={14} y={24} className="ph-label">{t(MEDIA[i1].vi, MEDIA[i1].en)} · n₁ = {n1.toFixed(2)}</text>
              <text x={14} y={H - 14} className="ph-label">{t(MEDIA[i2].vi, MEDIA[i2].en)} · n₂ = {n2.toFixed(2)}</text>
              <line x1={src.x} y1={src.y} x2={CX} y2={CY} className="ph-ray ph-ray-flow" />
              {out ? (
                <>
                  <line x1={CX} y1={CY} x2={out.x} y2={out.y} className="ph-ray ph-ray-flow ph-ray-alt" />
                  <line x1={CX} y1={CY} x2={refl.x} y2={refl.y} className="ph-ray" opacity={0.25} />
                </>
              ) : (
                <line x1={CX} y1={CY} x2={refl.x} y2={refl.y} className="ph-ray ph-ray-flow" />
              )}
              <text x={CX - 8} y={CY - 100} textAnchor="end" className="ph-label">θ₁ = {theta1}°</text>
              {th2 !== null && <text x={CX - 10} y={CY + 110} textAnchor="end" className="ph-label">θ₂ = {th2.toFixed(1)}°</text>}
              {tir && <text x={W - 14} y={24} textAnchor="end" className="ph-label" style={{ fill: "var(--accent-2)" }}>{t("Phản xạ toàn phần", "Total internal reflection")}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Góc tới θ₁", "Incident θ₁")}</span><b>{theta1}°</b></div>
            <div><span>{t("Góc khúc xạ θ₂", "Refracted θ₂")}</span><b>{th2 === null ? "—" : `${th2.toFixed(1)}°`}</b></div>
            <div><span>{t("Góc tới hạn", "Critical angle")}</span><b>{crit === null ? "—" : `${crit.toFixed(1)}°`}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <label className="field">
            <span className="field-head"><span>{t("Môi trường tới (trên)", "Incident medium (top)")}</span></span>
            <select value={i1} onChange={(e) => setI1(Number(e.target.value))}>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-head"><span>{t("Môi trường khúc xạ (dưới)", "Refracting medium (bottom)")}</span></span>
            <select value={i2} onChange={(e) => setI2(Number(e.target.value))}>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <Slider label={t("Góc tới θ₁", "Incident angle θ₁")} unit="°" value={theta1} min={0} max={85} onChange={setTheta1} />
          <p className="ph-note">{t("Ghi số liệu với các góc tới khác nhau, rồi vẽ sin θ₂ theo sin θ₁.", "Record several incident angles, then plot sin θ₂ against sin θ₁.")}</p>
        </>
      }
    />
  );
}
