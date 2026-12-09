import { useMemo, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Icon } from "../components/Icons";
import { Segmented, Slider } from "../components/Slider";
import { cross, genotypeName } from "./models";

const GENO = [{ value: 2, label: "AA" }, { value: 1, label: "Aa" }, { value: 0, label: "aa" }];
const gametes = (a: number) => (a === 2 ? ["A", "A"] : a === 1 ? ["A", "a"] : ["a", "a"]);

const C = contentOf("lai-mendel");

export function Mendel() {
  const { t } = useLang();
  const [a1, setA1] = useState(1);
  const [a2, setA2] = useState(1);
  const [n, setN] = useState(40);
  const [seed, setSeed] = useState(0);
  const c = cross(a1, a2);

  const obs = useMemo(() => {
    let dom = 0;
    for (let i = 0; i < n; i++) if (Math.random() < c.dominant) dom++;
    return dom / n;
  }, [a1, a2, n, seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const g1 = gametes(a1);
  const g2 = gametes(a2);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "a1", label: t("Số alen A của bố", "A alleles in father"), digits: 0 },
        { key: "a2", label: t("Số alen A của mẹ", "A alleles in mother"), digits: 0 },
        { key: "exp", label: t("Tỉ lệ trội lý thuyết (%)", "Expected dominant (%)"), digits: 1 },
        { key: "obs", label: t("Tỉ lệ trội quan sát (%)", "Observed dominant (%)"), digits: 1 },
        { key: "n", label: t("Số con", "Offspring"), digits: 0 },
      ]}
      snapshot={() => ({ a1, a2, exp: c.dominant * 100, obs: obs * 100, n })}
      needed={4}
      stage={
        <>
          <div className="punnett">
            <div className="pn-corner">{genotypeName(a1)} × {genotypeName(a2)}</div>
            {g2.map((g, i) => <div key={i} className="pn-head">{g}</div>)}
            {g1.map((a, r) => (
              <div className="pn-row" key={r}>
                <div className="pn-head">{a}</div>
                {g2.map((b, i) => {
                  const gt = a === "A" && b === "A" ? "AA" : a === "a" && b === "a" ? "aa" : "Aa";
                  return <div key={i} className={`pn-cell ${gt === "aa" ? "rec" : "dom"}`}>{gt}</div>;
                })}
              </div>
            ))}
          </div>
          <div className="bars">
            <div className="bar-row"><span>{t("Lý thuyết", "Expected")}</span><div className="bar big"><i style={{ width: `${c.dominant * 100}%` }} /></div><b>{(c.dominant * 100).toFixed(0)}% {t("trội", "dominant")}</b></div>
            <div className="bar-row"><span>{t(`Quan sát (${n} con)`, `Observed (${n})`)}</span><div className="bar big alt"><i style={{ width: `${obs * 100}%` }} /></div><b>{(obs * 100).toFixed(0)}% {t("trội", "dominant")}</b></div>
          </div>
          <div className="stats">
            <div><span>AA</span><b>{(c.AA * 100).toFixed(0)}%</b></div>
            <div><span>Aa</span><b>{(c.Aa * 100).toFixed(0)}%</b></div>
            <div><span>aa</span><b>{(c.aa * 100).toFixed(0)}%</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Segmented label={t("Kiểu gen bố", "Father genotype")} value={a1} options={GENO} onChange={setA1} />
          <Segmented label={t("Kiểu gen mẹ", "Mother genotype")} value={a2} options={GENO} onChange={setA2} />
          <Slider label={t("Số con sinh ra", "Number of offspring")} value={n} min={4} max={1000} step={4} onChange={setN} />
          <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}><Icon name="reset" size={15} /> {t("Sinh lại thế hệ con", "Regenerate offspring")}</button>
        </>
      }
    />
  );
}
