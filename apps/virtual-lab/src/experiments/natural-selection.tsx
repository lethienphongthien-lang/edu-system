import { useMemo, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { LineChart } from "../components/LineChart";
import { Slider } from "../components/Slider";
import { selectionRun } from "./models";

const GENS = 40;

const C = contentOf("chon-loc-tu-nhien");

export function NaturalSelection() {
  const { t } = useLang();
  const [bg, setBg] = useState(0.9);
  const [s, setS] = useState(0.3);
  const [p0, setP0] = useState(0.5);
  const run = useMemo(() => selectionRun(p0, bg, s, GENS), [p0, bg, s]);
  const final = run[run.length - 1][1];
  const reach = run.find(([, p]) => p >= 0.9 || p <= 0.1);
  const bark = Math.round(235 - bg * 175);
  const rnd = (i: number, k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const pop = Array.from({ length: 70 }, (_, i) => ({ x: rnd(i, 1) * 100, y: rnd(i, 2) * 70, dark: (i + 0.5) / 70 < final }));

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "bg", label: t("Độ sẫm của nền", "Background darkness"), digits: 2 },
        { key: "s", label: t("Sức ép chọn lọc", "Selection pressure"), digits: 2 },
        { key: "p0", label: t("Tần số sẫm ban đầu", "Initial dark frequency"), digits: 2 },
        { key: "gens", label: t("Số thế hệ đạt 90%", "Generations to 90%"), digits: 0 },
        { key: "final", label: t("Tần số sẫm sau 40 thế hệ", "Dark frequency after 40 gen."), digits: 3 },
      ]}
      snapshot={() => ({ bg, s, p0, gens: reach ? reach[0] : GENS, final })}
      needed={4}
      stage={
        <>
          <div className="viewport">
            <svg viewBox="0 0 560 300" role="img" aria-label={t("Quần thể bướm trên thân cây", "Moths on a tree trunk")}>
              <rect width={560} height={300} fill={`rgb(${bark},${Math.round(bark * 0.85)},${Math.round(bark * 0.7)})`} />
              {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 42 + 10} 0 q8 150 -6 300`} stroke="rgba(0,0,0,.12)" strokeWidth={3} fill="none" />)}
              {pop.map((m, i) => (
                <g key={i} transform={`translate(${30 + m.x * 5} ${30 + m.y * 3.6}) rotate(${rnd(i, 3) * 360})`}>
                  <ellipse rx={13} ry={7} fill={m.dark ? "#2b2118" : "#f5efe0"} stroke="rgba(255,255,255,.35)" />
                  <ellipse rx={4} ry={9} fill={m.dark ? "#1a1410" : "#e4d8bd"} />
                </g>
              ))}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Bướm sẫm sau 40 thế hệ", "Dark moths after 40 generations")}</span><b>{(final * 100).toFixed(1)}%</b></div>
            <div><span>{t("Đạt 90% (hoặc 10%) sau", "Reaches 90% (or 10%) after")}</span><b>{reach ? t(`${reach[0]} thế hệ`, `${reach[0]} generations`) : t("> 40 thế hệ", "> 40 generations")}</b></div>
          </div>
          <LineChart series={[{ label: "dark", color: "var(--accent)", points: run }]} xLabel={t("Thế hệ", "Generation")} yLabel={t("Tần số dạng sẫm", "Dark-form frequency")} yMax={1} xMax={GENS} />
        </>
      }
      controls={
        <>
          <Slider label={t("Độ sẫm của thân cây", "Trunk darkness")} value={bg} min={0} max={1} step={0.05} digits={2} onChange={setBg} />
          <Slider label={t("Sức ép của kẻ săn mồi", "Predation pressure")} value={s} min={0.05} max={0.6} step={0.05} digits={2} onChange={setS} />
          <Slider label={t("Tần số bướm sẫm ban đầu", "Initial dark-moth frequency")} value={p0} min={0.05} max={0.95} step={0.05} digits={2} onChange={setP0} />
        </>
      }
    />
  );
}
