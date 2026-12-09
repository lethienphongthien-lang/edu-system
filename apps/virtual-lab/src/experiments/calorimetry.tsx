import "../styles-chemistry.css";
import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Segmented, Slider } from "../components/Slider";
import { heatQ, mixFinalTemp, SUBSTANCES, tempChange } from "./models-chemistry";

const C = contentOf("nhiet-luong");
const SCALE = 600;

function Thermo({ x, value, label }: { x: number; value: number; label: string }) {
  const h = 130 * Math.min(1, Math.max(0, value) / SCALE);
  return (
    <g>
      <rect x={x - 7} y="30" width="14" height="130" rx="7" style={{ fill: "var(--surface-2)", stroke: "var(--muted)" }} strokeWidth="2" />
      <rect x={x - 4} y={160 - h} width="8" height={h} fill="#ef4444" />
      <circle cx={x} cy="168" r="11" fill="#ef4444" style={{ stroke: "var(--muted)" }} strokeWidth="2" />
      <text x={x} y="22" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: "var(--text)" }}>{value.toFixed(1)} °C</text>
      <text x={x} y="196" textAnchor="middle" fontSize="11" style={{ fill: "var(--muted)" }}>{label}</text>
    </g>
  );
}

export function Calorimetry() {
  const { t } = useLang();
  const [mode, setMode] = useState<"heat" | "mix">("heat");
  const [sub, setSub] = useState(0);
  const [m, setM] = useState(100);
  const [Q, setQ] = useState(4);
  const [m2, setM2] = useState(200);
  const [target] = useState(() => [35, 50, 65, 80][Math.floor(Math.random() * 4)]);
  const S = SUBSTANCES[sub];
  const name = (s: (typeof SUBSTANCES)[number]) => t(s.vi, s.en);

  const T0 = 20;
  const dT = tempChange(Q * 1000, m, S.c);
  const Tf = T0 + dT;
  const mixTf = mixFinalTemp(m, S.c, 100, m2, 4.18, 20);
  const mixDT = 100 - mixTf;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "m", label: t("Khối lượng m (g)", "Mass m (g)"), digits: 0 },
        { key: "c", label: t("c (J/g·K)", "c (J/g·K)"), digits: 3 },
        { key: "Q", label: t("Nhiệt lượng Q (kJ)", "Heat Q (kJ)"), digits: 2 },
        { key: "dT", label: t("ΔT (K)", "ΔT (K)"), digits: 1 },
      ]}
      snapshot={() => (mode === "heat" ? { m, c: S.c, Q, dT } : { m, c: S.c, Q: heatQ(m, S.c, mixDT) / 1000, dT: mixDT })}
      needed={5}
      challenge={{ text: b(`Ở chế độ đun nóng, đưa vật từ 20 °C lên ${target} °C (sai số ±2 °C).`, `In heating mode, raise the object from 20 °C to ${target} °C (±2 °C).`), done: mode === "heat" && Math.abs(Tf - target) <= 2 }}
      stage={
        <>
          <div className="viewport">
            {mode === "heat" ? (
              <svg className="chem-svg" viewBox="0 0 320 220" role="img" aria-label={t("Đun nóng một vật và nhiệt kế", "Heating an object with a thermometer")}>
                <rect x="60" y="120" width="100" height="14" rx="3" style={{ fill: "var(--muted)" }} />
                <rect x="70" y="60" width="80" height="60" rx="6" fill={S.color} opacity=".85" />
                <text x="110" y="95" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">{m} g</text>
                <text x="110" y="50" textAnchor="middle" fontSize="12" style={{ fill: "var(--text)" }}>{name(S)}</text>
                <path d={`M80 ${134} q10 -${8 + Math.min(30, Q * 3)} 15 0 q10 -${12 + Math.min(34, Q * 3)} 15 0 q10 -${8 + Math.min(30, Q * 3)} 15 0 q10 -${12 + Math.min(34, Q * 3)} 15 0 v14 h-60z`} fill="#f97316" opacity=".9" />
                <text x="110" y="168" textAnchor="middle" fontSize="12" style={{ fill: "var(--text)" }}>Q = {Q.toFixed(1)} kJ</text>
                <Thermo x={205} value={T0} label="T₀" />
                <Thermo x={265} value={Tf} label="T" />
              </svg>
            ) : (
              <svg className="chem-svg" viewBox="0 0 320 220" role="img" aria-label={t("Thả vật nóng vào nước lạnh", "Dropping a hot object into cold water")}>
                <rect x="14" y="70" width="64" height="50" rx="6" fill={S.color} opacity=".85" />
                <text x="46" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">{name(S)}</text>
                <text x="46" y="108" textAnchor="middle" fontSize="11" fill="#0f172a">{m} g</text>
                <path d="M84 95 H108 m-8 -6 l8 6 l-8 6" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--accent)" }} />
                <path d="M118 80 V160 H190 V80" fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
                <rect x="119.5" y="110" width="69" height="48.5" fill="#38bdf8" opacity=".45" />
                <text x="154" y="180" textAnchor="middle" fontSize="11" style={{ fill: "var(--text)" }}>{t("Nước", "Water")} {m2} g</text>
                <Thermo x={228} value={100} label="T₁" />
                <Thermo x={262} value={20} label="T₂" />
                <Thermo x={296} value={mixTf} label="T_f" />
              </svg>
            )}
          </div>
          <div className="stats">
            <div><span>{t("Nhiệt dung riêng c", "Specific heat c")}</span><b>{S.c} J/g·K</b></div>
            <div><span>{mode === "heat" ? "ΔT" : t("Nhiệt độ cuối T_f", "Final T_f")}</span><b>{mode === "heat" ? `${dT.toFixed(1)} K` : `${mixTf.toFixed(1)} °C`}</b></div>
            <div><span>Q = m·c·ΔT</span><b>{mode === "heat" ? (Q * 1000).toFixed(0) : heatQ(m, S.c, mixDT).toFixed(0)} J</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Segmented label={t("Chế độ", "Mode")} value={mode} options={[{ value: "heat" as const, label: t("Đun nóng", "Heating") }, { value: "mix" as const, label: t("Trộn (cân bằng nhiệt)", "Mixing (heat balance)") }]} onChange={setMode} />
          <Segmented label={mode === "heat" ? t("Chất", "Substance") : t("Vật nóng 100 °C", "Hot object at 100 °C")} value={sub} options={SUBSTANCES.map((s, i) => ({ value: i, label: name(s) }))} onChange={setSub} />
          <Slider label={t("Khối lượng m", "Mass m")} unit="g" value={m} min={50} max={500} step={10} onChange={setM} />
          {mode === "heat" ? (
            <Slider label={t("Nhiệt lượng cấp Q", "Heat supplied Q")} unit="kJ" value={Q} min={0.5} max={10} step={0.1} digits={1} onChange={setQ} />
          ) : (
            <Slider label={t("Khối lượng nước lạnh 20 °C", "Mass of cold water at 20 °C")} unit="g" value={m2} min={100} max={500} step={10} onChange={setM2} />
          )}
        </>
      }
    />
  );
}
