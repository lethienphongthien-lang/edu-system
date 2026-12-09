import "../styles-chemistry.css";
import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Slider } from "../components/Slider";
import { dilutedConc } from "./models-chemistry";

const C = contentOf("pha-loang");
const MAXV = 500;
const BASE = 220;
const H = 190;
const blue = (c: number) => 0.1 + 0.9 * Math.min(1, c / 2) ** 0.6;

function Dots({ count, x, w, top, bottom }: { count: number; x: number; w: number; top: number; bottom: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const fr = (v: number) => v - Math.floor(v);
        const fx = fr(Math.sin(i * 12.9898) * 43758.5453);
        const fy = fr(Math.sin(i * 78.233) * 12345.6789);
        return <circle key={i} cx={x + 6 + fx * (w - 12)} cy={top + 6 + fy * Math.max(0, bottom - top - 12)} r={2.6} fill="#1e3a8a" opacity={0.85} />;
      })}
    </>
  );
}

export function Dilution() {
  const { t } = useLang();
  const [c1, setC1] = useState(2);
  const [v1, setV1] = useState(50);
  const [vw, setVw] = useState(150);
  const [target] = useState(() => [0.1, 0.2, 0.25, 0.4, 0.5][Math.floor(Math.random() * 5)]);
  const v2 = v1 + vw;
  const c2 = dilutedConc(c1, v1, v2);
  const h1 = (H * v1) / MAXV;
  const h2 = (H * v2) / MAXV;
  const dots = Math.max(3, Math.min(48, Math.round((c1 * v1) / 4)));

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "c1", label: "C₁ (M)", digits: 1 },
        { key: "v1", label: "V₁ (mL)", digits: 0 },
        { key: "v2", label: t("V₂ sau pha (mL)", "Final V₂ (mL)"), digits: 0 },
        { key: "c2", label: "C₂ (M)", digits: 3 },
      ]}
      snapshot={() => ({ c1, v1, v2, c2 })}
      needed={5}
      challenge={{ text: b(`Pha dung dịch CuSO₄ có nồng độ ${target} M (sai số ±0,03 M) bằng cách chọn dung dịch gốc, thể tích lấy và lượng nước thêm.`, `Prepare a CuSO₄ solution of ${target} M (±0.03 M) by choosing the stock, the volume taken and the water added.`), done: Math.abs(c2 - target) <= 0.03 }}
      stage={
        <>
          <div className="viewport">
            <svg className="chem-svg" viewBox="0 0 320 266" role="img" aria-label={t("Dung dịch gốc và dung dịch sau khi pha loãng", "Stock solution and diluted solution")}>
              <rect x="20" y={BASE - h1} width="80" height={h1} fill="#2563eb" opacity={blue(c1)} />
              <Dots count={dots} x={20} w={80} top={BASE - h1} bottom={BASE} />
              <path d={`M20 ${BASE - H - 8} V${BASE} H100 V${BASE - H - 8}`} fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
              <rect x="190" y={BASE - h2} width="110" height={h2} fill="#2563eb" opacity={blue(c2)} />
              <Dots count={dots} x={190} w={110} top={BASE - h2} bottom={BASE} />
              <path d={`M190 ${BASE - H - 8} V${BASE} H300 V${BASE - H - 8}`} fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
              <text x="60" y="239" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: "var(--text)" }}>{t("Gốc", "Stock")}</text>
              <text x="60" y="255" textAnchor="middle" fontSize="11" style={{ fill: "var(--text)" }}>{c1.toFixed(1)} M · {v1} mL</text>
              <text x="245" y="239" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: "var(--text)" }}>{t("Sau pha", "Diluted")}</text>
              <text x="245" y="255" textAnchor="middle" fontSize="11" style={{ fill: "var(--text)" }}>{c2.toFixed(3)} M · {v2} mL</text>
              <path d="M112 110 H176 m-9 -7 l9 7 l-9 7" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--accent)" }} />
              <text x="144" y="94" textAnchor="middle" fontSize="12" fontWeight="700" style={{ fill: "var(--text)" }}>+ {vw} mL</text>
              <text x="144" y="130" textAnchor="middle" fontSize="10" style={{ fill: "var(--muted)" }}>{t("nước", "water")}</text>
              {[0, 1, 2].map((k) => <circle key={k} cx={236 + k * 16} cy={22 + k * 7} r="4" fill="#38bdf8" />)}
              <line x1="190" x2="300" y1={BASE - H} y2={BASE - H} strokeDasharray="3 4" style={{ stroke: "var(--muted)" }} opacity=".5" />
              <text x="296" y={BASE - H - 4} textAnchor="end" fontSize="10" style={{ fill: "var(--muted)" }}>500 mL</text>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Số mol chất tan", "Moles of solute")}</span><b>{((c1 * v1) / 1000).toFixed(3)} mol</b></div>
            <div><span>{t("Hệ số pha loãng", "Dilution factor")}</span><b>× {(v2 / v1).toFixed(2)}</b></div>
            <div><span>C₂</span><b>{c2.toFixed(3)} M</b><i className="swatch" style={{ background: "#2563eb", opacity: blue(c2) }} /></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Nồng độ dung dịch gốc C₁", "Stock concentration C₁")} unit="M" value={c1} min={0.5} max={2} step={0.1} digits={1} onChange={setC1} />
          <Slider label={t("Thể tích lấy từ dung dịch gốc V₁", "Volume taken from the stock V₁")} unit="mL" value={v1} min={10} max={100} step={5} onChange={setV1} />
          <Slider label={t("Thể tích nước thêm vào", "Water added")} unit="mL" value={vw} min={0} max={400} step={10} onChange={setVw} />
        </>
      }
    />
  );
}
