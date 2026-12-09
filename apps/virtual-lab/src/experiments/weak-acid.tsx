import "../styles-chemistry.css";
import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { LineChart } from "../components/LineChart";
import { Segmented, Slider } from "../components/Slider";
import { ACIDS, alphaOf, hConc, phOf } from "./models-chemistry";

const C = contentOf("axit-yeu");
const COLS = 20;
const TOTAL = 200;

export function WeakAcid() {
  const { t } = useLang();
  const [ai, setAi] = useState(3);
  const [pC, setPC] = useState(1);
  const [target] = useState(() => [2.5, 3, 3.5][Math.floor(Math.random() * 3)]);
  const A = ACIDS[ai];
  const Cc = 10 ** -pC;
  const ph = phOf(A.Ka, Cc);
  const alpha = alphaOf(A.Ka, Cc);
  const ionised = Math.round(alpha * TOTAL);
  const strong = A.Ka > 1;
  const curve = (Ka: number): [number, number][] => Array.from({ length: 31 }, (_, i) => [i * 0.1, phOf(Ka, 10 ** -(i * 0.1))]);
  const pctText = alpha >= 0.1 ? (alpha * 100).toFixed(0) : (alpha * 100).toPrecision(2);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "pKa", label: "pKa", digits: 2 },
        { key: "C", label: t("Nồng độ C (M)", "Concentration C (M)"), digits: 4 },
        { key: "pH", label: "pH", digits: 2 },
        { key: "alpha", label: t("Độ điện li α (%)", "Ionisation α (%)"), digits: 3 },
      ]}
      snapshot={() => ({ pKa: -Math.log10(A.Ka), C: Cc, pH: ph, alpha: alpha * 100 })}
      needed={5}
      challenge={{ text: b(`Chọn một axit yếu (không phải HCl) và nồng độ sao cho pH = ${target} (sai số ±0,15).`, `Choose a weak acid (not HCl) and a concentration so that the pH = ${target} (±0.15).`), done: !strong && Math.abs(ph - target) <= 0.15 }}
      stage={
        <>
          <div className="viewport canvas-wrap">
            <svg className="chem-svg" viewBox="0 0 340 190" role="img" aria-label={t("200 phân tử axit, một số đã điện li thành ion", "200 acid molecules, some ionised into ions")}>
              {Array.from({ length: TOTAL }, (_, i) => {
                const k = (i * 37) % TOTAL; // vị trí ô, rải đều
                const x = 15 + (k % COLS) * 16.5;
                const y = 12 + Math.floor(k / COLS) * 17;
                return i < ionised ? (
                  <g key={i}>
                    <circle cx={x - 3.5} cy={y} r="3.4" fill="#ef4444" />
                    <circle cx={x + 3.5} cy={y} r="3.4" fill="#3b82f6" />
                  </g>
                ) : (
                  <circle key={i} cx={x} cy={y} r="4.4" style={{ fill: "var(--muted)" }} opacity=".55" />
                );
              })}
            </svg>
          </div>
          <p className="muted small">
            <span style={{ color: "#ef4444" }}>●</span> H⁺ <span style={{ color: "#3b82f6" }}>●</span> A⁻ <span style={{ color: "var(--muted)" }}>●</span> HA
          </p>
          <div className="stats">
            <div><span>pH</span><b>{ph.toFixed(2)}</b></div>
            <div><span>[H⁺]</span><b>{hConc(A.Ka, Cc).toExponential(2)} M</b></div>
            <div><span>{t("Độ điện li α", "Ionisation α")}</span><b>{pctText}%</b></div>
            <div><span>{t("Ka", "Ka")}</span><b>{strong ? t("rất lớn (mạnh)", "very large (strong)") : A.Ka.toExponential(1)}</b></div>
          </div>
          <LineChart
            series={[
              { label: A.name, color: A.color, points: curve(A.Ka) },
              { label: "HCl", color: "var(--muted)", points: curve(1e7), dashed: true },
            ]}
            xLabel={t("−log C (nồng độ giảm dần →)", "−log C (more dilute →)")}
            yLabel="pH"
            xMax={3}
            yMax={8}
            markerX={pC}
          />
        </>
      }
      controls={
        <>
          <Segmented label={t("Axit", "Acid")} value={ai} options={ACIDS.map((a, i) => ({ value: i, label: a.name }))} onChange={setAi} />
          <Slider label={t("−log C (C = 10^−x mol/L)", "−log C (C = 10^−x mol/L)")} value={pC} min={0} max={3} step={0.25} digits={2} onChange={setPC} />
          <p className="muted small">C = {Cc >= 0.1 ? Cc.toFixed(2) : Cc.toPrecision(2)} M · pKa = {(-Math.log10(A.Ka)).toFixed(2)}</p>
        </>
      }
    />
  );
}
