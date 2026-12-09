import { useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { limitingFactor, photosynthesisRate } from "./models-biology";

const C = contentOf("quang-hop");

export function Photosynthesis() {
  const { t } = useLang();
  const [light, setLight] = useState(150);
  const [co2, setCo2] = useState(300);
  const [temp, setTemp] = useState(20);
  const [target] = useState(() => 22 + Math.round(Math.random() * 12));
  const rate = photosynthesisRate(light, co2, temp);
  const lim = limitingFactor(light, co2, temp);
  const limName = { light: t("Ánh sáng", "Light"), co2: "CO₂", temp: t("Nhiệt độ", "Temperature") }[lim];
  const curve: [number, number][] = Array.from({ length: 61 }, (_, i) => [i * 25, photosynthesisRate(i * 25, co2, temp)]);
  const n = Math.min(10, Math.round(rate / 3));
  const dur = Math.max(0.7, 3.2 - rate / 8);
  const rays = Math.round(light / 150);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "light", label: t("Ánh sáng (lux)", "Light (lux)"), digits: 0 },
        { key: "co2", label: "CO₂ (ppm)", digits: 0 },
        { key: "temp", label: t("Nhiệt độ (°C)", "Temperature (°C)"), digits: 0 },
        { key: "rate", label: t("Tốc độ QH (µmol/m²/s)", "Rate (µmol/m²/s)"), digits: 2 },
      ]}
      snapshot={() => ({ light, co2, temp, rate })}
      needed={5}
      challenge={{ text: b(`Đạt tốc độ quang hợp ít nhất ${target} µmol/m²/s.`, `Reach a photosynthesis rate of at least ${target} µmol/m²/s.`), done: rate >= target }}
      stage={
        <>
          <div className="viewport">
            <svg className="bio-svg" viewBox="0 0 400 230" role="img" aria-label={t("Rong đuôi chồn dưới ánh sáng", "Pondweed under light")}>
              <circle cx="60" cy="40" r="22" fill="#f59e0b" opacity={0.25 + 0.75 * Math.min(1, light / 1500)} />
              {Array.from({ length: 10 }, (_, i) => (
                <line key={i} x1={90 + i * 4} y1={30 + i * 10} x2={130 + i * 10} y2={50 + i * 12} stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" opacity={i < rays ? 0.9 : 0.1} />
              ))}
              <rect x="150" y="70" width="170" height="140" rx="10" fill="#bae6fd" opacity="0.45" stroke="var(--muted)" strokeWidth="2" />
              <path d="M235 205 C225 175 245 160 235 130 C228 112 240 100 236 88" stroke="#16a34a" strokeWidth="4" fill="none" strokeLinecap="round" />
              {[[235, 185, -1], [236, 160, 1], [236, 140, -1], [237, 118, 1], [236, 98, -1]].map(([x, y, s], i) => (
                <ellipse key={i} cx={x + s * 16} cy={y} rx="16" ry="6" fill="#22c55e" transform={`rotate(${s * -20} ${x + s * 16} ${y})`} />
              ))}
              {Array.from({ length: 10 }, (_, i) => (
                <circle key={i} className="bio-bubble" cx={222 + (i % 5) * 9} cy={150 - (i % 3) * 8} r={3 + (i % 3)} style={{ animationDuration: `${dur + (i % 4) * 0.25}s`, animationDelay: `${-i * 0.3}s`, display: i < n ? "block" : "none" }} />
              ))}
              <text x="160" y="224" className="mut">{t("Bọt khí O₂", "O₂ bubbles")}: {n}</text>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Tốc độ quang hợp", "Photosynthesis rate")}</span><b>{rate.toFixed(1)}</b></div>
            <div><span>{t("Yếu tố giới hạn", "Limiting factor")}</span><b>{limName}</b></div>
          </div>
          <LineChart
            series={[{ label: t("Theo ánh sáng", "Versus light"), color: "#16a34a", points: curve }]}
            dots={{ points: [[light, rate]], color: "#ef4444" }}
            xLabel={t("Cường độ ánh sáng (lux)", "Light intensity (lux)")} yLabel={t("Tốc độ (µmol/m²/s)", "Rate (µmol/m²/s)")} xMax={1500} yMax={42} markerX={light}
          />
        </>
      }
      controls={
        <>
          <Slider label={t("Cường độ ánh sáng", "Light intensity")} unit="lux" value={light} min={0} max={1500} step={25} onChange={setLight} />
          <Slider label={t("Nồng độ CO₂", "CO₂ concentration")} unit="ppm" value={co2} min={50} max={1000} step={10} onChange={setCo2} />
          <Slider label={t("Nhiệt độ", "Temperature")} unit="°C" value={temp} min={5} max={50} onChange={setTemp} />
        </>
      }
    />
  );
}
