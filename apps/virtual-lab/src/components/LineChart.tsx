import type { ReactNode } from "react";
import { useLang } from "../lib/lang";
import { useMode } from "../lib/mode";

export interface Series {
  label: string;
  color: string;
  points: [number, number][];
  dashed?: boolean;
}

interface Props {
  series?: Series[];
  dots?: { points: [number, number][]; color: string };
  xLabel: string;
  yLabel: string;
  xMax?: number;
  yMax?: number;
  yMin?: number;
  markerX?: number;
  /** Chú thích cách đọc; mặc định tự sinh từ nhãn hai trục (chế độ Cơ bản). */
  caption?: ReactNode;
}

const W = 560;
const H = 280;
const M = { l: 50, r: 16, t: 14, b: 42 };

function niceTicks(min: number, max: number, count = 5) {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(8));
  return out;
}

export function LineChart({ series = [], dots, xLabel, yLabel, xMax, yMax, yMin = 0, markerX, caption }: Props) {
  const { t } = useLang();
  const mode = useMode();
  const note = caption ?? (mode === "basic" ? t(`Cách đọc: trục ngang là “${xLabel}”, trục dọc là “${yLabel}”.`, `How to read: the horizontal axis is “${xLabel}”, the vertical axis is “${yLabel}”.`) : null);
  const all = [...series.flatMap((s) => s.points), ...(dots?.points ?? [])];
  const xm = xMax ?? Math.max(1e-9, ...all.map((p) => p[0])) * 1.08;
  const ym = yMax ?? Math.max(1e-9, ...all.map((p) => p[1])) * 1.1;
  const sx = (x: number) => M.l + (x / xm) * (W - M.l - M.r);
  const sy = (y: number) => H - M.b - ((y - yMin) / (ym - yMin)) * (H - M.t - M.b);

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} theo ${xLabel}`}>
        {niceTicks(yMin, ym).map((v) => (
          <g key={`y${v}`}>
            <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} className="c-grid" />
            <text x={M.l - 8} y={sy(v) + 4} textAnchor="end" className="c-tick">
              {+v.toFixed(2)}
            </text>
          </g>
        ))}
        {niceTicks(0, xm).map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - M.b + 17} textAnchor="middle" className="c-tick">
            {+v.toFixed(2)}
          </text>
        ))}
        <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} className="c-axis" />
        <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} className="c-axis" />
        <text x={(W + M.l) / 2} y={H - 5} textAnchor="middle" className="c-label">
          {xLabel}
        </text>
        <text transform={`translate(13 ${(H - M.b) / 2}) rotate(-90)`} textAnchor="middle" className="c-label">
          {yLabel}
        </text>
        {markerX !== undefined && markerX <= xm && <line x1={sx(markerX)} x2={sx(markerX)} y1={M.t} y2={H - M.b} className="c-marker" />}
        {series.map((s) => (
          <polyline
            key={s.label}
            fill="none"
            stroke={s.color}
            strokeWidth={2.6}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={s.dashed ? "6 5" : undefined}
            points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")}
          />
        ))}
        {dots?.points.map(([x, y], i) => (
          <circle key={i} cx={sx(x)} cy={sy(y)} r={5} fill={dots.color} className="c-dot" />
        ))}
      </svg>
      {note && <p className="chart-cap">{note}</p>}
      {series.length > 1 && (
        <figcaption className="legend">
          {series.map((s) => (
            <span key={s.label}>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
