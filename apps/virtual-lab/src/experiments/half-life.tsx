import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Icon } from "../components/Icons";
import { LineChart } from "../components/LineChart";
import { Segmented, Slider } from "../components/Slider";
import { decayProb, remaining } from "./models-chemistry";

const C = contentOf("chu-ky-ban-ra");
const SIZE = 350;
const RATE = 2; // giây mô phỏng trên mỗi giây thật
const STEP = 0.05;

interface Sim { alive: boolean[]; t: number; n: number; hist: [number, number][] }
const fresh = (n0: number): Sim => ({ alive: Array(n0).fill(true), t: 0, n: n0, hist: [[0, n0]] });

export function HalfLife() {
  const { t } = useLang();
  const [T, setT] = useState(4);
  const [n0, setN0] = useState(400);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [2, 3, 5, 6][Math.floor(Math.random() * 4)]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef<Sim>(fresh(400));
  const par = useRef({ T, n0, running });
  par.current = { T, n0, running };
  const [view, setView] = useState({ t: 0, n: 400, hist: sim.current.hist });

  useEffect(() => {
    sim.current = fresh(n0);
    setView({ t: 0, n: n0, hist: sim.current.hist });
  }, [T, n0]);

  const restart = () => {
    sim.current = fresh(n0);
    setView({ t: 0, n: n0, hist: sim.current.hist });
    setRunning(true);
  };

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const style = getComputedStyle(document.documentElement);
    let last = performance.now();
    let acc = 0;
    let shown = 0;
    let id = 0;
    const tick = (now: number) => {
      const s = sim.current;
      const { T: half, running: run } = par.current;
      const frame = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (run && s.t < 5 * half) {
        acc += frame * RATE;
        while (acc >= STEP) {
          acc -= STEP;
          s.t += STEP;
          const p = decayProb(STEP, half);
          for (let i = 0; i < s.alive.length; i++) if (s.alive[i] && Math.random() < p) { s.alive[i] = false; s.n--; }
          if (Math.round(s.t / STEP) % 10 === 0) s.hist.push([+s.t.toFixed(2), s.n]);
        }
      }
      const cols = s.alive.length === 100 ? 10 : 25;
      const cell = SIZE / cols;
      const accent = style.getPropertyValue("--accent").trim() || "#4f46e5";
      const line = style.getPropertyValue("--muted").trim() || "#94a3b8";
      ctx.clearRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < s.alive.length; i++) {
        const x = (i % cols) * cell + cell / 2;
        const y = Math.floor(i / cols) * cell + cell / 2;
        ctx.beginPath();
        if (s.alive[i]) { ctx.fillStyle = accent; ctx.arc(x, y, cell * 0.34, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.strokeStyle = line; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.arc(x, y, cell * 0.2, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      }
      if (now - shown > 200) { shown = now; setView({ t: s.t, n: s.n, hist: s.hist.slice() }); }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const xMax = 5 * T;
  const theory: [number, number][] = Array.from({ length: 61 }, (_, i) => [(xMax * i) / 60, remaining(n0, (xMax * i) / 60, T)]);
  const th = remaining(n0, view.t, T);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "T", label: t("Chu kỳ bán rã T (s)", "Half-life T (s)"), digits: 0 },
        { key: "t", label: t("Thời gian t (s)", "Time t (s)"), digits: 2 },
        { key: "N", label: t("Số hạt nhân N", "Nuclei N"), digits: 0 },
        { key: "lnN", label: "ln N", digits: 3 },
      ]}
      snapshot={() => (sim.current.n > 0 && sim.current.t > 0 ? { T, t: +sim.current.t.toFixed(2), N: sim.current.n, lnN: Math.log(sim.current.n) } : null)}
      needed={6}
      challenge={{ text: b(`Đặt chu kỳ bán rã T = ${target} s và chờ cho đến khi số hạt nhân còn lại dưới 30% ban đầu.`, `Set the half-life T = ${target} s and wait until fewer than 30% of the original nuclei remain.`), done: T === target && view.n < 0.3 * n0 }}
      stage={
        <>
          <div className="viewport canvas-wrap" style={{ maxWidth: 380, margin: "0 auto" }}>
            <canvas ref={canvas} width={SIZE} height={n0 === 100 ? SIZE : 224} aria-label={t("Lưới các hạt nhân, hạt nhân phân rã được vẽ rỗng", "Grid of nuclei; decayed nuclei are drawn hollow")} />
          </div>
          <div className="stats">
            <div><span>{t("Thời gian t", "Time t")}</span><b>{view.t.toFixed(1)} s ({(view.t / T).toFixed(2)} T)</b></div>
            <div><span>{t("Còn lại N", "Remaining N")}</span><b>{view.n}</b></div>
            <div><span>{t("Lý thuyết", "Theory")}</span><b>{th.toFixed(0)}</b></div>
          </div>
          <LineChart
            series={[
              { label: t("Mô phỏng", "Simulation"), color: "var(--accent)", points: view.hist },
              { label: t("Lý thuyết N₀(½)^(t/T)", "Theory N₀(½)^(t/T)"), color: "#f59e0b", points: theory, dashed: true },
            ]}
            xLabel={t("Thời gian (s)", "Time (s)")}
            yLabel={t("Số hạt nhân còn lại", "Nuclei remaining")}
            xMax={xMax}
            yMax={n0}
            markerX={view.t}
          />
        </>
      }
      controls={
        <>
          <Slider label={t("Chu kỳ bán rã T", "Half-life T")} unit="s" value={T} min={2} max={10} onChange={setT} />
          <Segmented label={t("Số hạt nhân ban đầu N₀", "Initial nuclei N₀")} value={n0} options={[{ value: 100, label: "100" }, { value: 400, label: "400" }]} onChange={setN0} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn ghost" onClick={() => setRunning((x) => !x)}>
              <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
            </button>
            <button className="btn ghost" onClick={restart}>{t("Làm lại", "Restart")}</button>
          </div>
        </>
      }
    />
  );
}
