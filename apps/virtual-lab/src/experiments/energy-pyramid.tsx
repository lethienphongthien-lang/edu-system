import { useState } from "react";
import "../styles-biology.css";
import { ExperimentShell } from "../components/ExperimentShell";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import { ecoEfficiency, energyLevels } from "./models-biology";

const C = contentOf("thap-nang-luong");
const COLORS = ["#16a34a", "#84cc16", "#f59e0b", "#f97316", "#ef4444"];
const fmt = (x: number) => (x >= 100 ? Math.round(x).toLocaleString("en-US") : x >= 1 ? x.toFixed(1) : x.toFixed(2));

export function EnergyPyramid() {
  const { t } = useLang();
  const [e1, setE1] = useState(50000);
  const [effPct, setEff] = useState(20);
  const [n, setN] = useState(2);
  const [target] = useState(() => [1, 10, 100][Math.floor(Math.random() * 3)]);
  const eff = effPct / 100;
  const lv = energyLevels(e1, eff, n);
  const top = lv[n - 1];
  const names = [t("Sinh vật sản xuất (cỏ)", "Producer (grass)"), t("Tiêu thụ bậc 1 (châu chấu)", "Primary consumer (grasshopper)"), t("Tiêu thụ bậc 2 (ếch)", "Secondary consumer (frog)"), t("Tiêu thụ bậc 3 (rắn)", "Tertiary consumer (snake)"), t("Tiêu thụ bậc 4 (đại bàng)", "Quaternary consumer (eagle)")];
  const H = 38;

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "e1", label: t("Năng lượng sản xuất (kJ)", "Producer energy (kJ)"), digits: 0 },
        { key: "eff", label: t("Hiệu suất (%)", "Efficiency (%)"), digits: 0 },
        { key: "n", label: t("Số bậc", "Levels"), digits: 0 },
        { key: "top", label: t("Năng lượng bậc cao nhất (kJ)", "Top-level energy (kJ)"), digits: 2 },
      ]}
      snapshot={() => ({ e1, eff: effPct, n, top })}
      needed={5}
      challenge={{ text: b(`Chỉnh để bậc cao nhất nhận từ ${target} kJ trở xuống (nhưng vẫn lớn hơn 0).`, `Adjust so the top level receives at most ${target} kJ (but more than 0).`), done: top <= target }}
      stage={
        <>
          <div className="viewport">
            <svg className="bio-svg" viewBox={`0 0 420 ${n * H + 14}`} role="img" aria-label={t("Tháp năng lượng", "Energy pyramid")}>
              {lv.map((e, i) => {
                const idx = n - 1 - i; // bậc cao ở trên
                const w = 70 + 250 * Math.pow(Math.max(e / e1, 0.0001), 0.2);
                return (
                  <g key={i}>
                    <rect x={(420 - w) / 2} y={4 + idx * H} width={w} height={H - 5} rx="6" fill={COLORS[i]} />
                    <text x="210" y={4 + idx * H + 24} textAnchor="middle" style={{ fill: "#fff", fontWeight: 700 }}>{fmt(e)} kJ</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="bio-legend">{lv.map((_, i) => <span key={i}><i style={{ background: COLORS[i] }} />{names[i]}</span>)}</div>
          <p className="bio-note">{t("Độ rộng chỉ mang tính minh họa (thang rút gọn); số kJ là giá trị thật.", "Bar width is illustrative (compressed scale); the kJ values are exact.")}</p>
          <div className="stats">
            <div><span>{t("Hiệu suất mỗi bậc", "Efficiency per step")}</span><b>{effPct}%</b></div>
            <div><span>{t("Còn lại ở bậc cao nhất", "Left at top level")}</span><b>{+((top / e1) * 100).toPrecision(3)}%</b></div>
            <div><span>{t("Mất tổng cộng", "Total lost")}</span><b>{((1 - top / e1) * 100).toFixed(2)}%</b></div>
          </div>
          <div className="bars">
            {lv.slice(1).map((e, i) => (
              <div className="bar-row" key={i}><span>{t(`Bậc ${i + 1} → ${i + 2}`, `Level ${i + 1} → ${i + 2}`)}</span><div className="bar big"><i style={{ width: `${ecoEfficiency(e, lv[i]) * 100}%`, background: COLORS[i + 1] }} /></div><b>{(ecoEfficiency(e, lv[i]) * 100).toFixed(0)}%</b></div>
            ))}
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Năng lượng của sinh vật sản xuất", "Producer energy")} unit="kJ" value={e1} min={1000} max={100000} step={1000} onChange={setE1} />
          <Slider label={t("Hiệu suất sinh thái mỗi bậc", "Ecological efficiency per step")} unit="%" value={effPct} min={5} max={25} onChange={setEff} />
          <Slider label={t("Số bậc dinh dưỡng", "Number of trophic levels")} value={n} min={2} max={5} onChange={setN} />
        </>
      }
    />
  );
}
