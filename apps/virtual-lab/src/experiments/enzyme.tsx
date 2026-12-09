import { useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { denatured, enzymePh, enzymeRate, enzymeTemp, michaelisMenten } from "./models-biology";

const C = contentOf("enzym");
const VMAX = 100;
const KM = 2;
const line = (xs: number[], f: (x: number) => number): [number, number][] => xs.map((x) => [x, f(x)]);
const range = (a: number, bb: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((bb - a) * i) / n);

export function Enzyme() {
  const { t } = useLang();
  const [temp, setTemp] = useState(25);
  const [ph, setPh] = useState(5);
  const [s, setS] = useState(2);
  const [target] = useState(() => 40 + Math.round(Math.random() * 4) * 10);
  const rate = enzymeRate(s, temp, ph, VMAX, KM);
  const dn = denatured(temp) && enzymeTemp(temp) < 0.5;
  const fit = enzymeTemp(temp) * enzymePh(ph);
  const nSub = Math.round((s / (s + KM)) * 6) + 1;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "temp", label: t("Nhiệt độ (°C)", "Temperature (°C)"), digits: 0 },
        { key: "ph", label: "pH", digits: 1 },
        { key: "s", label: t("Cơ chất [S] (mM)", "Substrate [S] (mM)"), digits: 1 },
        { key: "rate", label: t("Tốc độ v (µmol/phút)", "Rate v (µmol/min)"), digits: 1 },
      ]}
      snapshot={() => ({ temp, ph, s, rate })}
      needed={5}
      challenge={{ text: b(`Đạt tốc độ phản ứng ít nhất ${target} µmol/phút.`, `Reach a reaction rate of at least ${target} µmol/min.`), done: rate >= target }}
      stage={
        <>
          <div className="viewport">
            <svg className="bio-svg" viewBox="0 0 400 150" role="img" aria-label={t("Enzym và cơ chất", "Enzyme and substrate")}>
              {dn ? (
                <path d="M110 120 C90 60 150 30 180 70 C200 95 150 100 170 125 Z" fill="#9ca3af" stroke="#6b7280" strokeWidth="3" />
              ) : (
                <path d="M100 125 L100 70 C100 35 190 35 190 70 L190 125 L160 125 L160 80 L130 80 L130 125 Z" fill="#a78bfa" stroke="#7c3aed" strokeWidth="3" />
              )}
              <text x="95" y="143" className="mut">{dn ? t("Enzym bị biến tính", "Denatured enzyme") : t("Enzym", "Enzyme")}</text>
              {Array.from({ length: 7 }, (_, i) => (
                <g key={i} className="bio-sub" style={{ animationDelay: `${-i * 0.3}s`, display: i < nSub ? "block" : "none" }}>
                  <rect x={235 + (i % 4) * 36} y={30 + Math.floor(i / 4) * 40} width="22" height="22" rx="4" fill="#f59e0b" />
                </g>
              ))}
              <rect x="145" y="72" width="30" height="22" rx="4" fill="#f59e0b" opacity={dn ? 0 : fit} />
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Tốc độ v", "Rate v")}</span><b>{rate.toFixed(1)}</b></div>
            <div><span>{t("% so với Vmax", "% of Vmax")}</span><b>{((rate / VMAX) * 100).toFixed(0)}%</b></div>
            <div><span>Km</span><b>{KM} mM</b></div>
          </div>
          <LineChart series={[{ label: "T", color: "#ef4444", points: line(range(0, 70, 70), (x) => enzymeTemp(x) * 100) }]} dots={{ points: [[temp, enzymeTemp(temp) * 100]], color: "#111827" }} xLabel={t("Nhiệt độ (°C)", "Temperature (°C)")} yLabel={t("Hoạt tính (%)", "Activity (%)")} xMax={70} yMax={105} markerX={temp} />
          <LineChart series={[{ label: "pH", color: "#3b82f6", points: line(range(0, 14, 56), (x) => enzymePh(x) * 100) }]} dots={{ points: [[ph, enzymePh(ph) * 100]], color: "#111827" }} xLabel="pH" yLabel={t("Hoạt tính (%)", "Activity (%)")} xMax={14} yMax={105} markerX={ph} />
          <LineChart series={[{ label: "S", color: "#10b981", points: line(range(0, 20, 80), (x) => michaelisMenten(x, VMAX, KM)) }, { label: "Vmax/2", color: "#94a3b8", dashed: true, points: [[0, VMAX / 2], [20, VMAX / 2]] }]} dots={{ points: [[s, michaelisMenten(s, VMAX, KM)]], color: "#111827" }} xLabel={t("Cơ chất [S] (mM)", "Substrate [S] (mM)")} yLabel={t("v (µmol/phút)", "v (µmol/min)")} xMax={20} yMax={105} markerX={s} />
        </>
      }
      controls={
        <>
          <Slider label={t("Nhiệt độ", "Temperature")} unit="°C" value={temp} min={0} max={70} onChange={setTemp} />
          <Slider label="pH" value={ph} min={1} max={13} step={0.5} digits={1} onChange={setPh} />
          <Slider label={t("Nồng độ cơ chất [S]", "Substrate concentration [S]")} unit="mM" value={s} min={0.2} max={20} step={0.2} digits={1} onChange={setS} />
        </>
      }
    />
  );
}
