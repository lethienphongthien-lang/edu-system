import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Segmented, Slider } from "../components/Slider";
import { circuit } from "./models";

const C = contentOf("mach-dien");

export function CircuitLab() {
  const { t } = useLang();
  const [v, setV] = useState(6);
  const [r1, setR1] = useState(20);
  const [r2, setR2] = useState(40);
  const [mode, setMode] = useState<"series" | "parallel">("series");
  const [target] = useState(() => [0.2, 0.3, 0.4, 0.5, 0.6][Math.floor(Math.random() * 5)]);
  const c = circuit(v, r1, r2, mode);
  const dur = Math.max(0.35, 3.2 - c.current * 4); // dòng càng lớn, hạt chạy càng nhanh

  const W = 560, H = 300;
  const dot = (path: string, n: number, d: number, k: string) =>
    Array.from({ length: n }, (_, i) => (
      <circle key={`${k}${i}`} r={4} className="electron">
        <animateMotion dur={`${d}s`} begin={`${-(d * i) / n}s`} repeatCount="indefinite" path={path} />
      </circle>
    ));

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "v", label: t("U nguồn (V)", "Source U (V)"), digits: 1 },
        { key: "r1", label: "R₁ (Ω)", digits: 0 },
        { key: "r2", label: "R₂ (Ω)", digits: 0 },
        { key: "par", label: t("Song song=1 / Nối tiếp=0", "Parallel=1 / Series=0"), digits: 0 },
        { key: "req", label: t("R tương đương (Ω)", "Equivalent R (Ω)"), digits: 1 },
        { key: "I", label: t("Dòng tổng I (A)", "Total current I (A)"), digits: 3 },
      ]}
      snapshot={() => ({ v, r1, r2, par: mode === "parallel" ? 1 : 0, req: c.req, I: c.current })}
      needed={5}
      challenge={{ text: b(`Điều chỉnh nguồn và điện trở để dòng tổng I = ${target.toFixed(1)} A (sai số 0,02 A).`, `Adjust the source and resistors so the total current is I = ${target.toFixed(1)} A (±0.02 A).`), done: Math.abs(c.current - target) <= 0.02 }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Sơ đồ mạch điện", "Circuit diagram")}>
              <rect width={W} height={H} className="v-bg" />
              {mode === "series" ? (
                <>
                  <path d="M80 50 H480 V250 H80 Z" className="wire" />
                  {dot("M80 50 H480 V250 H80 Z", 10, dur, "s")}
                  <rect x={190} y={35} width={90} height={30} rx={6} className="part" />
                  <text x={235} y={55} textAnchor="middle" className="part-t">R₁ {r1} Ω</text>
                  <rect x={320} y={35} width={90} height={30} rx={6} className="part" />
                  <text x={365} y={55} textAnchor="middle" className="part-t">R₂ {r2} Ω</text>
                </>
              ) : (
                <>
                  <path d="M80 50 H400 M80 250 H400 M80 50 V250 M240 50 V250 M400 50 V250" className="wire" />
                  {dot("M80 50 H240 V250 H80 Z", Math.max(3, Math.round((c.i1 / c.current) * 10)), Math.max(0.35, 3.2 - c.i1 * 4), "a")}
                  {dot("M80 50 H400 V250 H80 Z", Math.max(3, Math.round((c.i2 / c.current) * 10)), Math.max(0.35, 3.2 - c.i2 * 4), "b")}
                  <rect x={195} y={135} width={90} height={30} rx={6} className="part" />
                  <text x={240} y={155} textAnchor="middle" className="part-t">R₁ {r1} Ω</text>
                  <rect x={355} y={135} width={90} height={30} rx={6} className="part" />
                  <text x={400} y={155} textAnchor="middle" className="part-t">R₂ {r2} Ω</text>
                </>
              )}
              <rect x={50} y={125} width={60} height={50} rx={8} className="battery" />
              <text x={80} y={146} textAnchor="middle" className="part-t on-dark">{v} V</text>
              <text x={80} y={164} textAnchor="middle" className="part-t on-dark">+  −</text>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("R tương đương", "Equivalent R")}</span><b>{c.req.toFixed(1)} Ω</b></div>
            <div><span>{t("Dòng tổng I", "Total current I")}</span><b>{c.current.toFixed(3)} A</b></div>
            <div><span>I₁ / I₂</span><b>{c.i1.toFixed(2)} / {c.i2.toFixed(2)} A</b></div>
            <div><span>U₁ / U₂</span><b>{c.u1.toFixed(1)} / {c.u2.toFixed(1)} V</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Segmented label={t("Cách mắc", "Arrangement")} value={mode} options={[{ value: "series", label: t("Nối tiếp", "Series") }, { value: "parallel", label: t("Song song", "Parallel") }]} onChange={setMode} />
          <Slider label={t("Hiệu điện thế nguồn U", "Source voltage U")} unit="V" value={v} min={1} max={12} step={0.5} digits={1} onChange={setV} />
          <Slider label={t("Điện trở R₁", "Resistance R₁")} unit="Ω" value={r1} min={10} max={100} step={5} onChange={setR1} />
          <Slider label={t("Điện trở R₂", "Resistance R₂")} unit="Ω" value={r2} min={10} max={100} step={5} onChange={setR2} />
        </>
      }
    />
  );
}
