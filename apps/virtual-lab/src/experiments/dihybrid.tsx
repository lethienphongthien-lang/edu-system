import { useMemo, useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Segmented, Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { genoLabel, mulberry32, PHENOS, phenoProbs, punnett4, simulateOffspring, type Pheno } from "./models-biology";

const C = contentOf("lai-hai-cap");
const COL: Record<Pheno, string> = { A_B_: "#10b981", A_bb: "#3b82f6", aaB_: "#f59e0b", aabb: "#ef4444" };
const label = (a: number, up: string, lo: string) => (a === 2 ? up + up : a === 1 ? up + lo : lo + lo);

export function Dihybrid() {
  const { t } = useLang();
  const [a1, setA1] = useState(1);
  const [b1, setB1] = useState(1);
  const [a2, setA2] = useState(1);
  const [b2, setB2] = useState(1);
  const [n, setN] = useState(32);
  const [seed, setSeed] = useState(1);
  const pn = punnett4([a1, b1], [a2, b2]);
  const pr = phenoProbs([a1, b1], [a2, b2]);
  const obs = useMemo(() => simulateOffspring([a1, b1], [a2, b2], n, mulberry32(seed * 7919 + n)), [a1, b1, a2, b2, n, seed]);
  const dev = PHENOS.reduce((s, k) => s + Math.abs(obs[k] / n - pr[k]), 0) * 100;
  const names: Record<Pheno, string> = {
    A_B_: t("Trội–trội (A_B_)", "Dominant–dominant (A_B_)"),
    A_bb: t("Trội–lặn (A_bb)", "Dominant–recessive (A_bb)"),
    aaB_: t("Lặn–trội (aaB_)", "Recessive–dominant (aaB_)"),
    aabb: t("Lặn–lặn (aabb)", "Recessive–recessive (aabb)"),
  };
  const opt = (up: string, lo: string) => [{ value: 2, label: up + up }, { value: 1, label: up + lo }, { value: 0, label: lo + lo }];

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "n", label: t("Số con", "Offspring"), digits: 0 },
        { key: "o1", label: t("Trội–trội quan sát (%)", "Observed A_B_ (%)"), digits: 1 },
        { key: "e1", label: t("Trội–trội lý thuyết (%)", "Expected A_B_ (%)"), digits: 1 },
        { key: "dev", label: t("Tổng độ lệch (%)", "Total deviation (%)"), digits: 1 },
      ]}
      snapshot={() => ({ n, o1: (obs.A_B_ / n) * 100, e1: pr.A_B_ * 100, dev })}
      needed={5}
      challenge={{ text: b("Tăng số con cho đến khi tổng độ lệch so với lý thuyết dưới 5%.", "Increase the number of offspring until the total deviation from theory drops below 5%."), done: dev < 5 }}
      stage={
        <>
          <div className="bio-punnett" role="table" aria-label="Punnett">
            <div className="hd">♂ \ ♀</div>
            {pn.g2.map((g, i) => <div key={i} className="hd">{g}</div>)}
            {pn.cells.map((row, r) => (
              <div key={r} style={{ display: "contents" }}>
                <div className="hd">{pn.g1[r]}</div>
                {row.map((c, i) => <div key={i} className={`cell ph-${c.pheno}`}>{genoLabel(c.geno)}</div>)}
              </div>
            ))}
          </div>
          <div className="bio-legend">{PHENOS.map((k) => <span key={k}><i style={{ background: COL[k] }} />{names[k]}</span>)}</div>
          <div className="bars">
            {PHENOS.map((k) => (
              <div key={k}>
                <div className="bar-row"><span>{t("Lý thuyết", "Expected")}</span><div className="bar big"><i style={{ width: `${pr[k] * 100}%`, background: COL[k] }} /></div><b>{(pr[k] * 16).toFixed(0)}/16</b></div>
                <div className="bar-row"><span>{t("Quan sát", "Observed")}</span><div className="bar big"><i style={{ width: `${(obs[k] / n) * 100}%`, background: COL[k], opacity: 0.6 }} /></div><b>{obs[k]} ({((obs[k] / n) * 100).toFixed(0)}%)</b></div>
              </div>
            ))}
          </div>
          <div className="stats">
            <div><span>{t("Tỉ lệ quan sát", "Observed ratio")}</span><b>{PHENOS.map((k) => (obs.aabb > 0 ? obs[k] / obs.aabb : 0).toFixed(1)).join(" : ")}</b></div>
            <div><span>{t("Tổng độ lệch", "Total deviation")}</span><b>{dev.toFixed(1)}%</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Segmented label={t("Bố – gen A", "Parent 1 – gene A")} value={a1} options={opt("A", "a")} onChange={setA1} />
          <Segmented label={t("Bố – gen B", "Parent 1 – gene B")} value={b1} options={opt("B", "b")} onChange={setB1} />
          <Segmented label={t("Mẹ – gen A", "Parent 2 – gene A")} value={a2} options={opt("A", "a")} onChange={setA2} />
          <Segmented label={t("Mẹ – gen B", "Parent 2 – gene B")} value={b2} options={opt("B", "b")} onChange={setB2} />
          <Slider label={t("Số con", "Number of offspring")} value={n} min={16} max={2000} step={16} onChange={setN} />
          <button className="btn ghost" onClick={() => setSeed((x) => x + 1)}><Icon name="reset" size={15} /> {t("Sinh lại đời con", "Regenerate offspring")}</button>
        </>
      }
    />
  );
}
