import "../styles-chemistry.css";
import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { LineChart } from "../components/LineChart";
import { Segmented, Slider } from "../components/Slider";
import { crystalMass, SALTS, SOL_T, solubilityAt, solutionState } from "./models-chemistry";

const C = contentOf("do-tan");
const BASE = 200;
const H = 150;
const fr = (v: number) => v - Math.floor(v);

export function Solubility() {
  const { t } = useLang();
  const [salt, setSalt] = useState(0);
  const [T, setT] = useState(60);
  const [m, setM] = useState(80);
  const [seeded, setSeeded] = useState(true);
  const [target] = useState(() => [50, 80, 120][Math.floor(Math.random() * 3)]);
  const sl = SALTS[salt];
  const S = solubilityAt(sl.data, T);
  const state = solutionState(m, S, seeded);
  const xtal = state === "crystals" ? crystalMass(m, S) : 0;
  const dissolved = state === "crystals" ? S : m;
  const ions = Math.round(dissolved / 4);
  const crystals = Math.min(40, Math.ceil(xtal / 3.5));
  const label = { unsat: t("Chưa bão hòa", "Unsaturated"), sat: t("Bão hòa", "Saturated"), super: t("Quá bão hòa", "Supersaturated"), crystals: t("Bão hòa, có tinh thể", "Saturated, with crystals") }[state];
  const curve = (data: number[]) => Array.from({ length: 21 }, (_, i) => [i * 5, solubilityAt(data, i * 5)] as [number, number]);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "T", label: t("Nhiệt độ (°C)", "Temperature (°C)"), digits: 0 },
        { key: "S", label: t("Độ tan S (g/100 g nước)", "Solubility S (g/100 g water)"), digits: 1 },
        { key: "m", label: t("Muối cho vào (g)", "Salt added (g)"), digits: 0 },
        { key: "xtal", label: t("Tinh thể (g)", "Crystals (g)"), digits: 1 },
      ]}
      snapshot={() => ({ T, S, m, xtal })}
      needed={5}
      challenge={{ text: b(`Với KNO₃, cho ${target} g muối vào 100 g nước rồi tìm nhiệt độ để dung dịch vừa bão hòa (chênh lệch không quá 3 g).`, `With KNO₃, put ${target} g of salt in 100 g of water and find the temperature at which the solution is just saturated (within 3 g).`), done: salt === 0 && m === target && Math.abs(m - S) <= 3 }}
      stage={
        <>
          <div className="viewport">
            <svg className="chem-svg" viewBox="0 0 320 230" role="img" aria-label={t("Cốc dung dịch muối với tinh thể ở đáy", "A beaker of salt solution with crystals at the bottom")}>
              <rect x="70" y={BASE - H} width="180" height={H} fill={sl.color} opacity={0.14 + 0.35 * Math.min(1, dissolved / 150)} />
              <path d={`M70 ${BASE - H - 10} V${BASE} H250 V${BASE - H - 10}`} fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
              {Array.from({ length: ions }, (_, i) => (
                <circle key={i} cx={78 + fr(Math.sin(i * 12.9898) * 43758.5453) * 164} cy={BASE - H + 8 + fr(Math.sin(i * 78.233) * 12345.6789) * (H - 40)} r="2.5" fill={sl.color} />
              ))}
              {Array.from({ length: crystals }, (_, i) => {
                const x = 80 + ((i * 0.618 * 7) % 1) * 150;
                const y = BASE - 8 - (i % 3) * 5;
                return <rect key={i} x={x} y={y} width="9" height="9" transform={`rotate(${(i * 37) % 60} ${x + 4} ${y + 4})`} style={{ fill: "var(--text)" }} opacity=".75" />;
              })}
              {state === "super" && <text x="160" y="60" textAnchor="middle" fontSize="12" style={{ fill: "var(--text)" }}>{t("Chưa kết tinh vì thiếu mầm", "No crystals yet: no seed")}</text>}
              <text x="160" y="222" textAnchor="middle" fontSize="12" style={{ fill: "var(--text)" }}>100 g {t("nước", "water")} + {m} g {sl.name} · {T} °C</text>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Trạng thái", "State")}</span><b>{label}</b></div>
            <div><span>{t("Độ tan S", "Solubility S")}</span><b>{S.toFixed(1)} g</b></div>
            <div><span>{t("Tinh thể lắng", "Settled crystals")}</span><b>{xtal.toFixed(1)} g</b></div>
          </div>
          <LineChart
            series={SALTS.map((s) => ({ label: s.name, color: s.color, points: curve(s.data) }))}
            dots={{ points: [[T, m]], color: "var(--text)" }}
            xLabel={t("Nhiệt độ (°C)", "Temperature (°C)")}
            yLabel={t("g / 100 g nước", "g / 100 g water")}
            xMax={SOL_T[5]}
            yMax={260}
            markerX={T}
          />
        </>
      }
      controls={
        <>
          <Segmented label={t("Muối", "Salt")} value={salt} options={SALTS.map((s, i) => ({ value: i, label: s.name }))} onChange={setSalt} />
          <Slider label={t("Nhiệt độ", "Temperature")} unit="°C" value={T} min={0} max={100} step={5} onChange={setT} />
          <Slider label={t("Muối cho vào 100 g nước", "Salt added to 100 g of water")} unit="g" value={m} min={0} max={150} step={5} onChange={setM} />
          <Segmented label={t("Mầm tinh thể", "Seed crystal")} value={seeded ? 1 : 0} options={[{ value: 1, label: t("Có", "Yes") }, { value: 0, label: t("Không (làm lạnh êm)", "No (slow cooling)") }]} onChange={(v) => setSeeded(v === 1)} />
        </>
      }
    />
  );
}
