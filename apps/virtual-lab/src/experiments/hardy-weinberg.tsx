import { useMemo, useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { driftRun, genotypeFreq, mulberry32 } from "./models-biology";

const C = contentOf("hardy-weinberg");
const GENS = 40;
const COLORS = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

export function HardyWeinberg() {
  const { t } = useLang();
  const [p, setP] = useState(0.5);
  const [n, setN] = useState(20);
  const [seed, setSeed] = useState(1);
  const f = genotypeFreq(p);
  const runs = useMemo(() => Array.from({ length: 6 }, (_, i) => driftRun(p, n, GENS, mulberry32(seed * 101 + i))), [p, n, seed]);
  const spread = runs.reduce((s, r) => s + Math.abs(r[GENS] - p), 0) / runs.length;
  const fixed = runs.filter((r) => r[GENS] === 0 || r[GENS] === 1).length;
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "p", label: t("Tần số alen p", "Allele frequency p"), digits: 2 },
        { key: "AA", label: "AA (%)", digits: 1 },
        { key: "Aa", label: "Aa (%)", digits: 1 },
        { key: "aa", label: "aa (%)", digits: 1 },
        { key: "n", label: t("Kích thước N", "Population size N"), digits: 0 },
        { key: "drift", label: t("Độ lệch trôi dạt |Δp|", "Drift deviation |Δp|"), digits: 3 },
      ]}
      snapshot={() => ({ p, AA: f.pp * 100, Aa: f.pq * 100, aa: f.qq * 100, n, drift: spread })}
      needed={4}
      challenge={{ text: b("Tìm kích thước quần thể đủ lớn để cả 6 quần thể giữ tần số alen sau 40 thế hệ lệch dưới 0,05.", "Find a population size large enough that all 6 populations stay within 0.05 of the starting allele frequency after 40 generations."), done: runs.every((r) => Math.abs(r[GENS] - p) < 0.05) }}
      stage={
        <>
          <div className="bars">
            {([["AA", "p²", f.pp, "#10b981"], ["Aa", "2pq", f.pq, "#3b82f6"], ["aa", "q²", f.qq, "#f59e0b"]] as const).map(([g, e, v, col]) => (
              <div className="bar-row" key={g}><span>{g} ({e})</span><div className="bar big"><i style={{ width: `${v * 100}%`, background: col }} /></div><b>{pct(v)}</b></div>
            ))}
          </div>
          <div className="stats">
            <div><span>p + q</span><b>1,00</b></div>
            <div><span>{t("Cố định hoặc mất alen", "Fixed or lost")}</span><b>{fixed} / 6</b></div>
            <div><span>{t("Lệch trung bình", "Mean deviation")}</span><b>{spread.toFixed(3)}</b></div>
          </div>
          <LineChart series={runs.map((r, i) => ({ label: `#${i + 1}`, color: COLORS[i], points: r.map((v, g) => [g, v] as [number, number]) }))} xLabel={t("Thế hệ", "Generation")} yLabel={t("Tần số alen A", "Frequency of A")} xMax={GENS} yMax={1} />
        </>
      }
      controls={
        <>
          <Slider label={t("Tần số alen A ban đầu (p)", "Initial frequency of A (p)")} value={p} min={0.05} max={0.95} step={0.05} digits={2} onChange={setP} />
          <Slider label={t("Số cá thể N", "Population size N")} value={n} min={5} max={500} step={5} onChange={setN} />
          <button className="btn ghost" onClick={() => setSeed((x) => x + 1)}><Icon name="reset" size={15} /> {t("Chạy lại 6 quần thể", "Rerun 6 populations")}</button>
        </>
      }
    />
  );
}
