import { useEffect, useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { Slider } from "../components/Slider";
import { gasPressure } from "./models-chemistry";

const C = contentOf("dinh-luat-khi");
const BW = 380;
const BH = 240;
const X0 = 16;
const Y0 = 24;
const Y1 = 216;
const PX_PER_L = 28;
const R = 4;

interface P { x: number; y: number; dx: number; dy: number; f: number }

export function GasLaws() {
  const { t } = useLang();
  const [T, setT] = useState(300);
  const [V, setV] = useState(6);
  const [n, setN] = useState(1);
  const [target] = useState(() => [150, 200, 300, 400][Math.floor(Math.random() * 4)]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const par = useRef({ T, V, n });
  par.current = { T, V, n };
  const hitsRef = useRef<number[]>([]);
  const [hitRate, setHitRate] = useState(0);

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const style = getComputedStyle(document.documentElement);
    const ps: P[] = [];
    let last = performance.now();
    let clock = 0;
    let shown = 0;
    let id = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const { T: temp, V: vol, n: mol } = par.current;
      const target = Math.round(mol * 30);
      const wall = X0 + vol * PX_PER_L;
      while (ps.length < target) {
        const a = Math.random() * Math.PI * 2;
        ps.push({ x: X0 + Math.random() * (wall - X0), y: Y0 + Math.random() * (Y1 - Y0), dx: Math.cos(a), dy: Math.sin(a), f: 0.6 + Math.random() * 0.8 });
      }
      ps.length = target;
      const speed = 90 * Math.sqrt(temp / 300);
      for (const p of ps) {
        p.x += p.dx * p.f * speed * dt;
        p.y += p.dy * p.f * speed * dt;
        if (p.x < X0 + R) { p.x = X0 + R; p.dx = Math.abs(p.dx); }
        if (p.x > wall - R) { p.x = wall - R; p.dx = -Math.abs(p.dx); hitsRef.current.push(clock); }
        if (p.y < Y0 + R) { p.y = Y0 + R; p.dy = Math.abs(p.dy); }
        if (p.y > Y1 - R) { p.y = Y1 - R; p.dy = -Math.abs(p.dy); }
      }
      hitsRef.current = hitsRef.current.filter((h) => h > clock - 2);
      if (now - shown > 300) { shown = now; setHitRate(hitsRef.current.length / Math.min(2, Math.max(clock, 0.3))); }

      const muted = style.getPropertyValue("--muted").trim() || "#64748b";
      const accent = style.getPropertyValue("--accent").trim() || "#4f46e5";
      ctx.clearRect(0, 0, BW, BH);
      ctx.strokeStyle = muted;
      ctx.lineWidth = 3;
      ctx.strokeRect(X0 - 1.5, Y0 - 1.5, BW - X0 - 6, Y1 - Y0 + 3);
      ctx.clearRect(wall - 1, Y0 + 1, BW, Y1 - Y0 - 2); // phần xi lanh phía sau pit-tông
      ctx.beginPath();
      ctx.moveTo(X0 - 1.5, Y0 - 1.5); ctx.lineTo(BW - 6, Y0 - 1.5);
      ctx.moveTo(X0 - 1.5, Y1 + 1.5); ctx.lineTo(BW - 6, Y1 + 1.5);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.fillRect(wall, Y0, 9, Y1 - Y0);
      ctx.fillRect(wall + 9, (Y0 + Y1) / 2 - 4, BW - 6 - wall - 9, 8);
      ctx.fillStyle = accent;
      for (const p of ps) { ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill(); }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const P = gasPressure(n, T, V);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "n", label: t("Lượng khí n (mol)", "Amount n (mol)"), digits: 1 },
        { key: "T", label: t("Nhiệt độ T (K)", "Temperature T (K)"), digits: 0 },
        { key: "V", label: t("Thể tích V (L)", "Volume V (L)"), digits: 1 },
        { key: "P", label: t("Áp suất P (kPa)", "Pressure P (kPa)"), digits: 1 },
      ]}
      snapshot={() => ({ n, T, V, P: P * (1 + (Math.random() - 0.5) * 0.02) })}
      needed={5}
      challenge={{ text: b(`Chỉnh nhiệt độ, thể tích và lượng khí để áp suất đạt ${target} kPa (sai số ±5 kPa).`, `Adjust temperature, volume and amount of gas so the pressure reaches ${target} kPa (±5 kPa).`), done: Math.abs(P - target) <= 5 }}
      stage={
        <>
          <div className="viewport canvas-wrap">
            <canvas ref={canvas} width={BW} height={BH} aria-label={t("Xi lanh có pit-tông và các phân tử khí", "A cylinder with a piston and gas molecules")} />
          </div>
          <div className="stats">
            <div><span>{t("Áp suất P = nRT/V", "Pressure P = nRT/V")}</span><b>{P.toFixed(1)} kPa</b></div>
            <div><span>{t("Va chạm vào pit-tông", "Hits on the piston")}</span><b>{hitRate.toFixed(0)} /s</b></div>
            <div><span>{t("Số phân tử mô phỏng", "Simulated molecules")}</span><b>{Math.round(n * 30)}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Nhiệt độ T", "Temperature T")} unit="K" value={T} min={200} max={500} step={10} onChange={setT} />
          <Slider label={t("Thể tích V (kéo pit-tông)", "Volume V (move the piston)")} unit="L" value={V} min={2} max={10} step={0.5} digits={1} onChange={setV} />
          <Slider label={t("Lượng khí n", "Amount of gas n")} unit="mol" value={n} min={0.2} max={2} step={0.1} digits={1} onChange={setN} />
        </>
      }
    />
  );
}
