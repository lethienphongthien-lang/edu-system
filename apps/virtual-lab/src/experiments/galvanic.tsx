import "../styles-chemistry.css";
import { useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Segmented } from "../components/Slider";
import { cellEmf, METALS, orderElectrodes } from "./models-chemistry";

const C = contentOf("pin-dien-hoa");
const nOf = (ion: string) => (ion.includes("²") ? 2 : 1);
const ionColor = (sym: string) => (sym === "Cu" ? "#38bdf8" : sym === "Fe" ? "#84cc16" : sym === "Ni" ? "#4ade80" : "#94a3b8");
const sgn = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);

export function Galvanic() {
  const { t } = useLang();
  const [l, setL] = useState(1); // Zn
  const [r, setR] = useState(5); // Cu
  const [range] = useState(() => [[0.4, 0.9], [1.0, 1.5], [1.5, 2.0], [2.0, 2.5]][Math.floor(Math.random() * 4)]);
  const same = l === r;
  const [an, ca] = orderElectrodes(l, r);
  const A = METALS[an];
  const K = METALS[ca];
  const E = same ? 0 : cellEmf(K.E, A.E);
  const leftIsAnode = l === an;
  const flow = same ? "" : leftIsAnode ? "M75 130 V45 H245 V130" : "M245 130 V45 H75 V130";
  const half = (m: (typeof METALS)[number], anode: boolean) => {
    const n = nOf(m.ion);
    return anode ? `${m.sym} → ${m.ion} + ${n}e⁻` : `${m.ion} + ${n}e⁻ → ${m.sym}`;
  };
  const pick = [l, r].map((i) => METALS[i]);
  const beaker = (x: number, m: (typeof METALS)[number], role: string, rx: string) => (
    <g>
      <rect x={x} y="125" width="110" height="85" fill={ionColor(m.sym)} opacity=".28" />
      <rect x={x + 47} y="40" width="16" height="140" fill={m.color} stroke="#475569" />
      <path d={`M${x} 100 V210 H${x + 110} V100`} fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
      <text x={x + 55} y="226" textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: "var(--text)" }}>{m.sym} | {m.ion}</text>
      <text x={x + 55} y="241" textAnchor="middle" fontSize="10" style={{ fill: "var(--text)" }}>{role}</text>
      <text x={x + 55} y="256" textAnchor="middle" fontSize="10" style={{ fill: "var(--muted)" }}>{rx}</text>
    </g>
  );

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "eCat", label: t("E° catot (V)", "Cathode E° (V)"), digits: 2 },
        { key: "eAn", label: t("E° anot (V)", "Anode E° (V)"), digits: 2 },
        { key: "E", label: t("E° pin (V)", "Cell E° (V)"), digits: 2 },
      ]}
      snapshot={() => (same ? null : { eCat: K.E, eAn: A.E, E })}
      needed={5}
      challenge={{ text: b(`Chọn cặp kim loại cho suất điện động chuẩn từ ${range[0].toFixed(1)} V đến dưới ${range[1].toFixed(1)} V.`, `Choose a pair of metals whose standard emf is from ${range[0].toFixed(1)} V up to (not including) ${range[1].toFixed(1)} V.`), done: !same && E >= range[0] && E < range[1] }}
      stage={
        <>
          <div className="viewport">
            <svg className="chem-svg" viewBox="0 0 320 264" role="img" aria-label={t("Pin Galvani với cầu muối và vôn kế", "Galvanic cell with salt bridge and voltmeter")}>
              {beaker(20, pick[0], leftIsAnode && !same ? t("anot (−)", "anode (−)") : same ? "" : t("catot (+)", "cathode (+)"), same ? "" : half(pick[0], leftIsAnode))}
              {beaker(190, pick[1], !leftIsAnode && !same ? t("anot (−)", "anode (−)") : same ? "" : t("catot (+)", "cathode (+)"), same ? "" : half(pick[1], !leftIsAnode))}
              <path d="M105 140 V95 H215 V140" fill="none" strokeWidth="11" strokeLinecap="round" style={{ stroke: "var(--muted)" }} opacity=".45" />
              <text x="160" y="88" textAnchor="middle" fontSize="10" style={{ fill: "var(--muted)" }}>{t("cầu muối", "salt bridge")}</text>
              <path d="M75 130 V45 H140 M180 45 H245 V130" fill="none" strokeWidth="2.5" style={{ stroke: "var(--text)" }} />
              {!same && [0, 1, 2, 3, 4].map((k) => (
                <circle key={flow + k} r="4.5" fill="#f59e0b">
                  <animateMotion dur="3s" begin={`${-k * 0.6}s`} repeatCount="indefinite" path={flow} />
                </circle>
              ))}
              <circle cx="160" cy="45" r="19" style={{ fill: "var(--surface)", stroke: "var(--text)" }} strokeWidth="2.5" />
              <text x="160" y="38" textAnchor="middle" fontSize="9" style={{ fill: "var(--muted)" }}>V</text>
              <text x="160" y="53" textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: "var(--text)" }}>{E.toFixed(2)}</text>
              {!same && <text x="160" y="22" textAnchor="middle" fontSize="11" style={{ fill: "var(--text)" }}>e⁻ {leftIsAnode ? "→" : "←"}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("E° catot", "Cathode E°")}</span><b>{same ? "–" : `${K.sym} ${sgn(K.E)} V`}</b></div>
            <div><span>{t("E° anot", "Anode E°")}</span><b>{same ? "–" : `${A.sym} ${sgn(A.E)} V`}</b></div>
            <div><span>{t("E° pin", "Cell E°")}</span><b>{same ? t("Chưa có pin", "No cell") : `${E.toFixed(2)} V`}</b></div>
          </div>
          {same && <p className="muted small">{t("Hai nửa pin giống nhau nên không có chênh lệch thế: chọn hai kim loại khác nhau.", "Both half-cells are the same, so there is no potential difference: pick two different metals.")}</p>}
        </>
      }
      controls={
        <>
          <Segmented label={t("Nửa pin bên trái", "Left half-cell")} value={l} options={METALS.map((m, i) => ({ value: i, label: m.sym }))} onChange={setL} />
          <Segmented label={t("Nửa pin bên phải", "Right half-cell")} value={r} options={METALS.map((m, i) => ({ value: i, label: m.sym }))} onChange={setR} />
          <p className="muted small">{t("Kim loại có E° thấp hơn tự làm anot (nhường electron).", "The metal with the lower E° automatically becomes the anode (gives up electrons).")}</p>
        </>
      }
    />
  );
}
