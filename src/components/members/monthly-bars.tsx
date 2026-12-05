"use client";
import { useState } from "react";

type Row = { label: string; v: number };

/** Khoảng chia trục dọc gọn: tối đa ~5 vạch, số nguyên khi dữ liệu là đếm. */
function niceTicks(max: number, decimals: boolean): number[] {
  const m = Math.max(max, decimals ? 1 : 2);
  const step = m <= 4 ? 1 : m <= 10 ? 2 : m <= 25 ? 5 : m <= 60 ? 10 : 20;
  const top = Math.ceil(m / step) * step;
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}

/**
 * Biểu đồ cột theo tháng: trục dọc có số, đường lưới mờ, cột bo góc đầu cột, rê chuột (hoặc Tab) để xem số liệu từng tháng.
 * Nhãn trục ngang chỉ hiện vài mốc để không chồng chữ.
 */
export function MonthlyBars({ title, unit, rows, color, hint }: { title: string; unit: string; rows: Row[]; color: string; hint?: string }) {
  const [hot, setHot] = useState<number | null>(null);
  const W = 480, H = 150, L = 26, B = 18, T = 8, R = 4;
  const plotW = W - L - R, plotH = H - B - T;
  const max = Math.max(0, ...rows.map((r) => r.v));
  const ticks = niceTicks(max, rows.some((r) => !Number.isInteger(r.v)));
  const top = ticks[ticks.length - 1] || 1;
  const slot = rows.length ? plotW / rows.length : plotW;
  const bw = Math.max(2, Math.min(22, slot - 2)); // khe 2px giữa các cột
  const total = Math.round(rows.reduce((s, r) => s + r.v, 0) * 10) / 10;
  const labelAt = new Set(rows.length <= 6 ? rows.map((_, i) => i) : [0, Math.floor((rows.length - 1) / 2), rows.length - 1]);
  const cur = hot !== null ? rows[hot] : null;

  return (
    <figure className="relative">
      <figcaption className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted">{hint ?? `Tổng ${total} ${unit}`}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={`${title}: ${rows.map((r) => `${r.label} ${r.v}`).join(", ")}`}>
        {ticks.map((t) => {
          const y = T + plotH - (t / top) * plotH;
          return (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y} y2={y} stroke="currentColor" strokeOpacity={t === 0 ? 0.35 : 0.1} strokeWidth={1} />
              <text x={L - 5} y={y + 3} textAnchor="end" fontSize={9} fill="currentColor" fillOpacity={0.55}>{t}</text>
            </g>
          );
        })}
        {rows.map((r, i) => {
          const x = L + i * slot + (slot - bw) / 2;
          const h = (r.v / top) * plotH;
          const active = hot === i;
          return (
            <g key={r.label}>
              {r.v > 0 && <rect x={x} y={T + plotH - h} width={bw} height={h} rx={Math.min(3, bw / 2)} fill={color} fillOpacity={hot === null || active ? 1 : 0.45} />}
              {r.v === 0 && <rect x={x} y={T + plotH - 1.5} width={bw} height={1.5} fill="currentColor" fillOpacity={0.25} />}
              {labelAt.has(i) && <text x={x + bw / 2} y={H - 4} textAnchor={i === 0 ? "start" : i === rows.length - 1 ? "end" : "middle"} fontSize={9} fill="currentColor" fillOpacity={0.55}>{r.label}</text>}
              {/* vùng rê chuột rộng hơn cột, cao hết khung vẽ */}
              <rect x={L + i * slot} y={T} width={slot} height={plotH} fill="transparent" tabIndex={0} role="img" aria-label={`${r.label}: ${r.v} ${unit}`}
                onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)} className="outline-none" />
            </g>
          );
        })}
      </svg>
      {cur && hot !== null && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-md border border-border bg-slate-900 px-2 py-1 text-xs text-white shadow-lg"
          style={{ left: `${((L + hot * slot + slot / 2) / W) * 100}%`, top: 18 }}>
          <div className="font-semibold tabular-nums">{cur.v} {unit}</div>
          <div className="text-white/70">Tháng {cur.label}</div>
        </div>
      )}
    </figure>
  );
}
