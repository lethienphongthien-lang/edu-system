import "../styles-chemistry.css";
import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Slider } from "../components/Slider";
import { kEq } from "./models-chemistry";

const C = contentOf("can-bang-hoa-hoc");
const KF = 3; // s⁻¹ (thang thời gian mô phỏng)
const N1_0 = 0.02;
const BH = 130;

interface St { n1: number; n2: number; time: number }

export function Equilibrium() {
  const { t } = useLang();
  const [T, setT] = useState(298);
  const [V, setV] = useState(1);
  const [target] = useState(() => [60, 75, 90][Math.floor(Math.random() * 3)]);
  const sim = useRef<St>({ n1: N1_0, n2: 0, time: 0 });
  const par = useRef({ T, V });
  par.current = { T, V };
  const [st, setSt] = useState<St>({ ...sim.current });

  useEffect(() => {
    let last = performance.now();
    let shown = 0;
    let id = 0;
    const tick = (now: number) => {
      const frame = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const { T: temp, V: vol } = par.current;
      const K = kEq(temp);
      const kr = KF / K;
      const sub = 25;
      const dt = frame / sub;
      for (let i = 0; i < sub; i++) {
        const c1 = s.n1 / vol;
        const c2 = s.n2 / vol;
        const rate = (KF * c1 - kr * c2 * c2) * vol * dt; // mol N2O4 phân li
        s.n1 = Math.max(0, s.n1 - rate);
        s.n2 = Math.max(0, s.n2 + 2 * rate);
      }
      s.time += frame;
      if (now - shown > 60) { shown = now; setSt({ ...s }); }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const K = kEq(T);
  const c1 = st.n1 / V;
  const c2 = st.n2 / V;
  const Q = c1 > 1e-9 ? (c2 * c2) / c1 : Infinity;
  const atEq = Number.isFinite(Q) && Math.abs(Q - K) / K < 0.02;
  const frac = st.n1 + st.n2 > 0 ? (100 * st.n2) / (st.n1 + st.n2) : 0;
  const dir = atEq ? t("Cân bằng (Q ≈ K)", "At equilibrium (Q ≈ K)") : Q < K ? t("Q < K: chuyển theo chiều thuận →", "Q < K: shifts forward →") : t("Q > K: chuyển theo chiều nghịch ←", "Q > K: shifts backward ←");
  const W = 100 * V;
  const boxX = 20;
  const dotsN1 = Math.round(st.n1 * 500);
  const dotsN2 = Math.round(st.n2 * 500);
  const wob = (i: number, ph: number) => Math.sin(st.time * 3 + i * 1.7 + ph) * 4;
  const pos = (i: number, salt: number) => [boxX + 10 + (((i * 0.618 + salt) % 1) * (W - 20)) + wob(i, 0), 34 + (((i * 0.7548 + salt * 0.7) % 1) * (BH - 28)) + wob(i, 2)] as const;
  const maxC = 0.1;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "T", label: t("Nhiệt độ T (K)", "Temperature T (K)"), digits: 0 },
        { key: "c1", label: "[N₂O₄] (M)", digits: 4 },
        { key: "c2", label: "[NO₂] (M)", digits: 4 },
        { key: "K", label: t("K đo được", "Measured K"), digits: 4 },
      ]}
      snapshot={() => (atEq ? { T, c1, c2, K: (c2 * c2) / c1 } : null)}
      needed={5}
      challenge={{ text: b(`Đưa hệ về trạng thái cân bằng với ít nhất ${target}% số phân tử là NO₂ (đổi nhiệt độ hoặc thể tích rồi chờ cân bằng).`, `Bring the system to equilibrium with at least ${target}% of the molecules as NO₂ (change temperature or volume, then wait).`), done: atEq && frac >= target }}
      stage={
        <>
          <div className="viewport">
            <svg className="chem-svg" viewBox="0 0 320 250" role="img" aria-label={t("Bình chứa hỗn hợp N₂O₄ và NO₂ và nồng độ hai chất", "A flask of N₂O₄ and NO₂ with their concentrations")}>
              <rect x={boxX} y="30" width={W} height={BH} fill="#b45309" opacity={Math.min(0.85, c2 * 14)} />
              <rect x={boxX} y="30" width={W} height={BH} fill="none" strokeWidth="3" style={{ stroke: "var(--muted)" }} />
              {Array.from({ length: dotsN1 }, (_, i) => {
                const [x, y] = pos(i, 0.1);
                return <g key={`a${i}`}><circle cx={x - 2.5} cy={y} r="3" fill="#60a5fa" /><circle cx={x + 2.5} cy={y} r="3" fill="#60a5fa" /></g>;
              })}
              {Array.from({ length: dotsN2 }, (_, i) => {
                const [x, y] = pos(i + 500, 0.4);
                return <circle key={`b${i}`} cx={x} cy={y} r="3.2" fill="#7c2d12" />;
              })}
              <text x={boxX} y="20" fontSize="11" style={{ fill: "var(--text)" }}>V = {V.toFixed(1)} L · <tspan fill="#60a5fa">●●</tspan> N₂O₄ <tspan fill="#7c2d12">●</tspan> NO₂</text>
              {[
                { label: "[N₂O₄]", v: c1, color: "#60a5fa", y: 198 },
                { label: "[NO₂]", v: c2, color: "#7c2d12", y: 222 },
              ].map((r) => (
                <g key={r.label}>
                  <text x="20" y={r.y + 10} fontSize="11" style={{ fill: "var(--text)" }}>{r.label}</text>
                  <rect x="72" y={r.y} width="220" height="13" rx="3" style={{ fill: "var(--surface-2)" }} />
                  <rect x="72" y={r.y} width={Math.min(220, (220 * r.v) / maxC)} height="13" rx="3" fill={r.color} />
                  <text x="296" y={r.y + 10} fontSize="10" textAnchor="end" style={{ fill: "var(--text)" }}>{r.v.toFixed(3)}</text>
                </g>
              ))}
              <g fontSize="11" style={{ fill: "var(--text)" }}>
                <text x={boxX + W + 20} y="70">K = {K.toFixed(4)}</text>
                <text x={boxX + W + 20} y="90">Q = {Number.isFinite(Q) ? Q.toFixed(4) : "∞"}</text>
                <text x={boxX + W + 20} y="110">NO₂: {frac.toFixed(0)}%</text>
              </g>
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Chiều chuyển dịch", "Direction")}</span><b style={{ fontSize: "1rem" }}>{dir}</b></div>
            <div><span>K ({T} K)</span><b>{K.toFixed(4)}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Nhiệt độ T", "Temperature T")} unit="K" value={T} min={273} max={373} step={5} onChange={setT} />
          <Slider label={t("Thể tích bình V", "Flask volume V")} unit="L" value={V} min={0.5} max={2} step={0.1} digits={1} onChange={setV} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn ghost" onClick={() => { sim.current.n1 = Math.min(0.1, sim.current.n1 + 0.01); }}>+ 0,01 mol N₂O₄</button>
            <button className="btn ghost" onClick={() => { sim.current.n2 = Math.min(0.1, sim.current.n2 + 0.01); }}>+ 0,01 mol NO₂</button>
            <button className="btn ghost" onClick={() => { sim.current.n1 = N1_0; sim.current.n2 = 0; }}>{t("Làm lại", "Reset")}</button>
          </div>
          <p className="muted small">{t("Ghi số liệu chỉ khi hệ đã cân bằng (Q ≈ K).", "Record data only once the system is at equilibrium (Q ≈ K).")}</p>
        </>
      }
    />
  );
}
