import { useMemo, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { equilibrium, simulateLv, type LvParams } from "./models";

const C = contentOf("moi-thu-san-moi");

export function PredatorPrey() {
  const { t } = useLang();
  const [p, setP] = useState<LvParams>({ a: 1, b: 0.1, c: 1.5, d: 0.075, prey0: 20, pred0: 10 });
  const set = (k: keyof LvParams) => (v: number) => setP((s) => ({ ...s, [k]: v }));
  const sim = useMemo(() => simulateLv(p, 30), [p]);
  const eq = equilibrium(p);
  const peak = Math.max(...sim.prey.map((q) => q[1]), ...sim.pred.map((q) => q[1]));
  const phase: [number, number][] = sim.prey.map((q, i) => [q[1], sim.pred[i][1]]);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "a", label: t("a (mồi sinh sản)", "a (prey births)"), digits: 2 },
        { key: "b", label: t("b (bị bắt)", "b (predation)"), digits: 2 },
        { key: "c", label: t("c (thú chết)", "c (predator death)"), digits: 2 },
        { key: "d", label: t("d (chuyển hóa)", "d (conversion)"), digits: 3 },
        { key: "preyEq", label: t("Mồi cân bằng", "Prey equilibrium"), digits: 1 },
        { key: "predEq", label: t("Thú cân bằng", "Predator equilibrium"), digits: 1 },
      ]}
      snapshot={() => ({ ...p, preyEq: eq.prey, predEq: eq.pred })}
      needed={4}
      stage={
        <>
          <div className="stats">
            <div><span>{t("Mồi cân bằng", "Prey equilibrium")}</span><b>{eq.prey.toFixed(1)}</b></div>
            <div><span>{t("Thú săn mồi cân bằng", "Predator equilibrium")}</span><b>{eq.pred.toFixed(1)}</b></div>
            <div><span>{t("Mồi tối đa", "Peak prey")}</span><b>{Math.max(...sim.prey.map((q) => q[1])).toFixed(0)}</b></div>
          </div>
          <LineChart
            series={[
              { label: t("Mồi (thỏ)", "Prey (rabbits)"), color: "#10b981", points: sim.prey },
              { label: t("Thú săn mồi (cáo)", "Predators (foxes)"), color: "#ef4444", points: sim.pred },
            ]}
            xLabel={t("Thời gian", "Time")} yLabel={t("Số lượng", "Population")} yMax={Math.ceil(peak * 1.1)} xMax={30}
          />
          <LineChart series={[{ label: "phase", color: "var(--accent)", points: phase }]} xLabel={t("Số mồi", "Prey")} yLabel={t("Số thú săn mồi", "Predators")} />
        </>
      }
      controls={
        <>
          <Slider label={t("Mồi sinh sản (a)", "Prey birth rate (a)")} value={p.a} min={0.2} max={2} step={0.1} digits={1} onChange={set("a")} />
          <Slider label={t("Tốc độ bị bắt (b)", "Predation rate (b)")} value={p.b} min={0.02} max={0.2} step={0.01} digits={2} onChange={set("b")} />
          <Slider label={t("Thú săn mồi chết (c)", "Predator death rate (c)")} value={p.c} min={0.5} max={3} step={0.1} digits={1} onChange={set("c")} />
          <Slider label={t("Hiệu suất chuyển hóa (d)", "Conversion efficiency (d)")} value={p.d} min={0.02} max={0.15} step={0.005} digits={3} onChange={set("d")} />
          <Slider label={t("Mồi ban đầu", "Initial prey")} value={p.prey0} min={5} max={80} onChange={set("prey0")} />
          <Slider label={t("Thú săn mồi ban đầu", "Initial predators")} value={p.pred0} min={2} max={60} onChange={set("pred0")} />
          <button className="btn ghost" onClick={() => setP((s) => ({ ...s, prey0: Math.round(eq.prey), pred0: Math.round(eq.pred) }))}>{t("Đặt ở điểm cân bằng", "Set to equilibrium")}</button>
        </>
      }
    />
  );
}
