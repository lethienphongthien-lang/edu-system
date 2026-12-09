import { useEffect, useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { doublingTime, expGrowth, logisticGrowth, maxGrowthRate } from "./models-biology";

const C = contentOf("tang-truong-quan-the");
const T = 30;

export function PopulationGrowth() {
  const { t } = useLang();
  const [r, setR] = useState(0.8);
  const [k, setK] = useState(500);
  const [n0, setN0] = useState(10);
  const [time, setTime] = useState(0);
  const [play, setPlay] = useState(true);
  const [target] = useState(() => Math.round((1.5 + Math.random() * 3) * 10) / 10);
  const td = doublingTime(r);
  useEffect(() => {
    if (!play) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((x) => (x + dt * 3 > T ? 0 : x + dt * 3));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [play]);

  const pts = (f: (x: number) => number): [number, number][] => Array.from({ length: 61 }, (_, i) => [i * 0.5, f(i * 0.5)]);
  const nNow = logisticGrowth(n0, r, k, time);
  const dots = Math.min(150, Math.round((nNow / k) * 150));

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "r", label: t("Tốc độ sinh r (/ngày)", "Growth rate r (/day)"), digits: 2 },
        { key: "td", label: t("Thời gian nhân đôi (ngày)", "Doubling time (days)"), digits: 2 },
        { key: "k", label: t("Sức chứa K", "Carrying capacity K"), digits: 0 },
        { key: "mx", label: t("Tốc độ tăng cực đại rK/4", "Max growth rK/4"), digits: 1 },
      ]}
      snapshot={() => ({ r, td, k, mx: maxGrowthRate(r, k) })}
      needed={5}
      challenge={{ text: b(`Chỉnh r để thời gian nhân đôi bằng khoảng ${target} ngày.`, `Adjust r so the doubling time is about ${target} days.`), done: Math.abs(td - target) < 0.15 }}
      stage={
        <>
          <div className="viewport" style={{ padding: 10 }}>
            <svg className="bio-svg" viewBox="0 0 400 130" role="img" aria-label={t("Các cá thể trong môi trường", "Individuals in the habitat")}>
              <rect x="2" y="2" width="396" height="126" rx="10" fill="var(--surface-2)" stroke="var(--line)" />
              {Array.from({ length: dots }, (_, i) => <circle key={i} cx={14 + (i % 30) * 12.6} cy={16 + Math.floor(i / 30) * 22 + ((i * 7) % 5)} r="4.5" fill="#10b981" />)}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Thời gian", "Time")}</span><b>{time.toFixed(1)} {t("ngày", "days")}</b></div>
            <div><span>N</span><b>{Math.round(nNow)}</b></div>
            <div><span>{t("Nhân đôi sau", "Doubles every")}</span><b>{td.toFixed(2)} {t("ngày", "days")}</b></div>
          </div>
          <LineChart
            series={[
              { label: t("Logistic", "Logistic"), color: "#10b981", points: pts((x) => logisticGrowth(n0, r, k, x)) },
              { label: t("Mũ", "Exponential"), color: "#ef4444", dashed: true, points: pts((x) => Math.min(expGrowth(n0, r, x), k * 1.3)) },
              { label: "K", color: "#94a3b8", dashed: true, points: [[0, k], [T, k]] },
            ]}
            xLabel={t("Thời gian (ngày)", "Time (days)")} yLabel={t("Số cá thể N", "Individuals N")} xMax={T} yMax={Math.round(k * 1.3)} markerX={time}
          />
        </>
      }
      controls={
        <>
          <Slider label={t("Tốc độ sinh r", "Growth rate r")} unit={t("/ngày", "/day")} value={r} min={0.1} max={1} step={0.05} digits={2} onChange={setR} />
          <Slider label={t("Sức chứa môi trường K", "Carrying capacity K")} value={k} min={100} max={1000} step={50} onChange={setK} />
          <Slider label={t("Số cá thể ban đầu", "Initial individuals")} value={n0} min={2} max={100} onChange={setN0} />
          <button className="btn ghost" onClick={() => setPlay((x) => !x)}><Icon name={play ? "pause" : "play"} size={15} /> {play ? t("Tạm dừng", "Pause") : t("Chạy", "Play")}</button>
        </>
      }
    />
  );
}
