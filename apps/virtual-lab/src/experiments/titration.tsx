import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { LineChart } from "../components/LineChart";
import { Segmented, Slider } from "../components/Slider";
import { equivalenceVolume, indicatorColor, INDICATORS, titrationPh } from "./models";

const C = contentOf("chuan-do");

export function Titration() {
  const { t } = useLang();
  const [cA, setCA] = useState(0.1);
  const [vA, setVA] = useState(25);
  const [cB, setCB] = useState(() => [0.08, 0.12, 0.15, 0.2][Math.floor(Math.random() * 4)]);
  const [vB, setVB] = useState(0);
  const [ind, setInd] = useState(0);

  const ph = titrationPh(cA, vA, cB, vB);
  const vEq = equivalenceVolume(cA, vA, cB);
  const vMax = Math.max(Math.ceil(vEq * 2), 10);
  const curve: [number, number][] = Array.from({ length: 241 }, (_, i) => {
    const v = (vMax * i) / 240;
    return [v, titrationPh(cA, vA, cB, v)];
  });
  const color = indicatorColor(INDICATORS[ind], ph);
  const fill = 0.38 + 0.2 * (vA + vB) / (vA + vMax);
  const burette = 1 - vB / vMax;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "cA", label: "C_A (M)", digits: 2 },
        { key: "vA", label: "V_A (mL)", digits: 0 },
        { key: "cB", label: "C_B (M)", digits: 2 },
        { key: "vEq", label: t("V_B tương đương (mL)", "Equivalence V_B (mL)"), digits: 2 },
      ]}
      snapshot={() => ({ cA, vA, cB, vEq })}
      needed={4}
      challenge={{ text: b("Nồng độ bazơ được chọn ngẫu nhiên. Hãy nhỏ bazơ đến khi dung dịch vừa chuyển sang môi trường bazơ (pH ≥ 8,2), thừa không quá 0,3 mL.", "The base concentration is random. Add base until the solution has just turned basic (pH ≥ 8.2) with no more than 0.3 mL excess."), done: ph >= 8.2 && vB - vEq <= 0.3 }}
      stage={
        <>
          <div className="lab-bench">
            <svg viewBox="0 0 260 260" className="glass" role="img" aria-label={t("Buret và bình tam giác", "Burette and conical flask")}>
              <rect x="116" y="6" width="28" height="100" rx="4" className="g-line" fill="none" />
              <rect x="118" y={8 + 96 * (1 - burette)} width="24" height={96 * burette} fill="#60a5fa" opacity=".55" />
              <path d="M125 106 h10 v18 h-10z" className="g-line" fill="none" />
              {vB > 0 && <circle cx="130" cy="130" r="3" fill={color} />}
              <path d="M104 140 h52 v44 l44 62 q5 8 -5 8 h-130 q-10 0 -5 -8 l44 -62 z" className="g-line" fill="none" />
              <clipPath id="fl"><path d="M104 140 h52 v44 l44 62 q5 8 -5 8 h-130 q-10 0 -5 -8 l44 -62 z" /></clipPath>
              <rect x="40" y={254 - 112 * fill} width="180" height={112 * fill} fill={color} clipPath="url(#fl)" opacity={0.92} />
            </svg>
            <div className="big-ph">
              <span>pH</span>
              <b>{ph.toFixed(2)}</b><i className="swatch" style={{ background: color }} />
              <small>{ph < 6.9 ? t("Môi trường axit", "Acidic") : ph > 7.1 ? t("Môi trường bazơ", "Basic") : t("Trung tính", "Neutral")}</small>
            </div>
          </div>
          <LineChart series={[{ label: "pH", color: "var(--accent)", points: curve }]} xLabel={t("Thể tích bazơ đã nhỏ (mL)", "Base added (mL)")} yLabel="pH" yMax={14} xMax={vMax} markerX={vB} />
        </>
      }
      controls={
        <>
          <Slider label={t("Thể tích bazơ đã nhỏ", "Base added")} unit="mL" value={vB} min={0} max={vMax} step={0.05} digits={2} onChange={setVB} />
          <Slider label={t("Nồng độ axit C_A", "Acid concentration C_A")} unit="M" value={cA} min={0.05} max={0.2} step={0.01} digits={2} onChange={setCA} />
          <Slider label={t("Thể tích axit V_A", "Acid volume V_A")} unit="mL" value={vA} min={10} max={50} onChange={setVA} />
          <Slider label={t("Nồng độ bazơ C_B", "Base concentration C_B")} unit="M" value={cB} min={0.05} max={0.2} step={0.01} digits={2} onChange={setCB} />
          <Segmented label={t("Chất chỉ thị", "Indicator")} value={ind} options={INDICATORS.map((i, k) => ({ value: k, label: i.name }))} onChange={setInd} />
          <button className="btn ghost" onClick={() => setVB(+vEq.toFixed(2))}>{t("Nhảy đến điểm tương đương", "Jump to equivalence point")}</button>
        </>
      }
    />
  );
}
