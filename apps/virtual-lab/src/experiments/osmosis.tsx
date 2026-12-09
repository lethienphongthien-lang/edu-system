import { useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { cellVolume, potatoChange } from "./models-biology";

const C = contentOf("tham-thau");
const ISO = 0.3;

export function Osmosis() {
  const { t } = useLang();
  const [c, setC] = useState(0.1);
  const [m0, setM0] = useState(5);
  const pct = potatoChange(c, ISO);
  const mass = m0 * (1 + pct / 100);
  const vol = cellVolume(c, ISO);
  const s = Math.max(0.42, Math.min(1, Math.sqrt(vol / 1.18)));
  const state = Math.abs(pct) < 1.5 ? t("Đẳng trương", "Isotonic") : pct > 0 ? t("Trương nước", "Turgid") : s < 0.8 ? t("Co nguyên sinh", "Plasmolysed") : t("Mềm nhũn", "Flaccid");
  const curve: [number, number][] = Array.from({ length: 41 }, (_, i) => [i * 0.02, potatoChange(i * 0.02, ISO)]);
  const W = 150, H = 110;
  const pw = (W - 8) * s, ph = (H - 8) * s;
  const shade = Math.min(1, c / 0.8);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "c", label: t("Nồng độ (M)", "Concentration (M)"), digits: 2 },
        { key: "m0", label: t("Khối lượng đầu (g)", "Initial mass (g)"), digits: 1 },
        { key: "m", label: t("Khối lượng sau (g)", "Final mass (g)"), digits: 2 },
        { key: "pct", label: t("Thay đổi (%)", "Change (%)"), digits: 1 },
      ]}
      snapshot={() => ({ c, m0, m: mass, pct })}
      needed={5}
      challenge={{ text: b("Tìm nồng độ muối làm khối lượng khoai không đổi (đẳng trương).", "Find the salt concentration at which the potato mass does not change (isotonic)."), done: Math.abs(pct) < 1 }}
      stage={
        <>
          <div className="viewport">
            <svg className="bio-svg" viewBox="0 0 420 220" role="img" aria-label={t("Tế bào trong dung dịch", "A cell in solution")}>
              <rect x="10" y="20" width="400" height="190" rx="12" fill="#38bdf8" opacity={0.15 + 0.5 * shade} stroke="var(--muted)" strokeWidth="2" />
              {Array.from({ length: Math.round(c * 30) }, (_, i) => <circle key={i} cx={30 + ((i * 53) % 360)} cy={40 + ((i * 37) % 150)} r="3" fill="#f59e0b" />)}
              <g transform={`translate(${210 - W / 2} ${115 - H / 2})`}>
                <rect width={W} height={H} rx="10" fill="none" stroke="#16a34a" strokeWidth="5" />
                <rect className="bio-proto" x={(W - pw) / 2} y={(H - ph) / 2} width={pw} height={ph} rx="14" fill="#86efac" stroke="#15803d" strokeWidth="2" />
                <ellipse className="bio-proto" cx={W / 2} cy={H / 2} rx={pw * 0.22} ry={ph * 0.22} fill="#4ade80" />
              </g>
              <g className="bio-water">
                <text x="30" y="14" className="mut">{pct > 1 ? t("Nước vào tế bào →", "Water moves in →") : pct < -1 ? t("← Nước ra khỏi tế bào", "← Water moves out") : t("Nước vào = ra", "Water in = out")}</text>
              </g>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Khối lượng", "Mass")}</span><b>{mass.toFixed(2)} g</b></div>
            <div><span>{t("Thay đổi", "Change")}</span><b>{pct > 0 ? "+" : ""}{pct.toFixed(1)}%</b></div>
            <div><span>{t("Trạng thái", "State")}</span><b>{state}</b></div>
          </div>
          <LineChart series={[{ label: "Δm", color: "#16a34a", points: curve }]} dots={{ points: [[c, pct]], color: "#ef4444" }} xLabel={t("Nồng độ dung dịch (M)", "Solution concentration (M)")} yLabel={t("Δ khối lượng (%)", "Δ mass (%)")} xMax={0.8} yMax={20} yMin={-20} markerX={c} />
          <p className="bio-note">{t("Điểm đẳng trương nằm ở nơi đường cong cắt trục 0.", "The isotonic point is where the curve crosses zero.")}</p>
        </>
      }
      controls={
        <>
          <Slider label={t("Nồng độ dung dịch muối", "Salt solution concentration")} unit="M" value={c} min={0} max={0.8} step={0.05} digits={2} onChange={setC} />
          <Slider label={t("Khối lượng khoai ban đầu", "Initial potato mass")} unit="g" value={m0} min={2} max={10} step={0.5} digits={1} onChange={setM0} />
        </>
      }
    />
  );
}
