import Link from "next/link";
import type { ReactNode } from "react";
import { TablePager } from "./table-pager";

export type Bar = { label: string; value: number; hint?: string };

export function Stat({ label, value, note, tone }: { label: string; value: string | number; note?: string; tone?: "bad" | "warn" | "good" }) {
  return (
    <div className={`card stat${tone ? ` ${tone}` : ""}`}>
      <div className="v">{value}</div>
      <div className="l">{label}</div>
      {note ? <div className="n">{note}</div> : null}
    </div>
  );
}

/** Lưới chỉ số: số cột chọn theo số ô để các hàng luôn đều nhau (8 ô → 2 hàng × 4, hoặc 1 hàng × 8 khi màn hình rộng). */
export function Kpi({ children, n }: { children: ReactNode; n: number }) {
  return <div className={`kpi k${n}`}>{children}</div>;
}

/** Hàng 12 cột: bọc từng khối bằng <S span={n}>. */
export function Row({ children }: { children: ReactNode }) {
  return <div className="row">{children}</div>;
}
export function S({ span, children }: { span: 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12; children: ReactNode }) {
  return <div className={`s${span}`}>{children}</div>;
}

export function Pager({ page, pages, total, href, size }: { page: number; pages: number; total: number; href: (p: number) => string; size: number }) {
  const last = Math.max(pages, 1);
  const nums: (number | "…")[] = [];
  for (let p = 1; p <= last; p++) if (p === 1 || p === last || Math.abs(p - page) <= 2) nums.push(p); else if (nums[nums.length - 1] !== "…") nums.push("…");
  const from = total === 0 ? 0 : (page - 1) * size + 1, to = Math.min(page * size, total);
  return (
    <div className="pager">
      <span>Hiển thị {from}–{to} / {total}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
        {page > 1 ? <Link className="pg" href={href(page - 1)}>← Trước</Link> : <span className="pg off">← Trước</span>}
        {nums.map((n, i) => n === "…" ? <span key={`e${i}`}>…</span> : n === page ? <span key={n} className="pg on" aria-current="page">{n}</span> : <Link key={n} className="pg" href={href(n)}>{n}</Link>)}
        {page < last ? <Link className="pg" href={href(page + 1)}>Sau →</Link> : <span className="pg off">Sau →</span>}
      </span>
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section>
      <div className="sec-head"><h2>{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function Card({ title, children, note }: { title?: string; children: ReactNode; note?: string }) {
  return <div className="card">{title ? <h3>{title}</h3> : null}{children}{note ? <p className="sub" style={{ marginTop: 10 }}>{note}</p> : null}</div>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "bad" | "warn" | "good" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

/** Thanh ngang một màu; giá trị ghi thẳng cạnh thanh nên không phụ thuộc màu. */
export function BarList({ title, bars, unit = "", decimals = 0, empty = "Chưa có dữ liệu.", max: fixedMax }: { title: string; bars: Bar[]; unit?: string; decimals?: number; empty?: string; max?: number }) {
  const max = fixedMax ?? Math.max(...bars.map((b) => Math.abs(b.value)), 0);
  return (
    <Card title={title}>
      {bars.length === 0 ? <p className="empty">{empty}</p> : (
        <ul className="bars">
          {bars.map((b) => (
            <li key={b.label} className="bar" title={`${b.label}: ${b.value.toFixed(decimals)}${unit}${b.hint ? ` (${b.hint})` : ""}`}>
              <span className="name">{b.label}</span>
              <span className="track"><span className="fill" style={{ display: "block", width: `${max ? (Math.abs(b.value) / max) * 100 : 0}%` }} /></span>
              <span className="val">{b.value.toFixed(decimals)}{unit}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Cột đứng cho chuỗi theo thời gian ít điểm (≤ 14). */
export function Columns({ title, bars, decimals = 0 }: { title: string; bars: Bar[]; decimals?: number }) {
  const max = Math.max(...bars.map((b) => b.value), 0);
  return (
    <Card title={title}>
      <div className="cols">
        {bars.map((b) => (
          <div key={b.label} className="col" title={`${b.label}: ${b.value.toFixed(decimals)}`}>
            <span className="val">{b.value.toFixed(decimals)}</span>
            <span className="fill" style={{ height: `${max ? (b.value / max) * 78 : 0}%` }} />
            <span className="name">{b.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Biểu đồ đường SVG một chuỗi (cho chuỗi dài). Mỗi điểm có tooltip; đầu và cuối trục có nhãn. */
export function LineChart({ title, points, decimals = 0, unit = "" }: { title: string; points: Bar[]; decimals?: number; unit?: string }) {
  const W = 900, H = 210, P = { l: 36, r: 14, t: 14, b: 28 };
  const max = Math.max(...points.map((p) => p.value), 1);
  const x = (i: number) => P.l + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <Card title={title}>
      {points.length === 0 ? <p className="empty">Chưa có dữ liệu.</p> : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} style={{ width: "100%", height: "auto" }}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(max * t)} y2={y(max * t)} stroke="var(--line)" strokeWidth="1" />
              <text x={P.l - 6} y={y(max * t) + 4} textAnchor="end" fontSize="11" fill="var(--text-2)">{(max * t).toFixed(decimals > 0 ? 1 : 0)}</text>
            </g>
          ))}
          <path d={path} fill="none" stroke="var(--series-1)" strokeWidth="2" />
          {points.map((p, i) => (
            <circle key={p.label} cx={x(i)} cy={y(p.value)} r="4" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2">
              <title>{`${p.label}: ${p.value.toFixed(decimals)}${unit}`}</title>
            </circle>
          ))}
          <text x={P.l} y={H - 8} fontSize="11" fill="var(--text-2)">{points[0].label}</text>
          <text x={W - P.r} y={H - 8} fontSize="11" textAnchor="end" fill="var(--text-2)">{points[points.length - 1].label}</text>
        </svg>
      )}
    </Card>
  );
}

export type Col<T> = { head: string; cell: (r: T) => ReactNode; align?: "right"; className?: string };

export function DataTable<T>({ title, rows, cols, empty = "Không có dữ liệu.", csv, limitNote, pageSize = 20 }: { title?: string; rows: T[]; cols: Col<T>[]; empty?: string; csv?: string; limitNote?: string; pageSize?: number }) {
  return (
    <Card title={title}>
      {csv ? <div className={`tbl-tools${title ? "" : " flat"}`}><a className="btn" href={csv}>Xuất CSV</a></div> : null}
      {rows.length === 0 ? <p className="empty">{empty}</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>{cols.map((c) => <th key={c.head} className={c.align === "right" ? "r" : undefined}>{c.head}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i} hidden={i >= pageSize}>{cols.map((c) => <td key={c.head} className={c.align === "right" ? "r" : undefined}>{c.cell(r)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      <TablePager size={pageSize} total={rows.length} />
      {limitNote ? <p className="sub" style={{ marginTop: 8 }}>{limitNote}</p> : null}
    </Card>
  );
}

export function Alert({ tone, title, detail, href, count }: { tone: "bad" | "warn" | "info"; title: string; detail?: string; href?: string; count: number }) {
  const body = (
    <div className={`alert ${tone}`}>
      <span className="count">{count}</span>
      <span><strong>{title}</strong>{detail ? <><br /><span className="sub">{detail}</span></> : null}</span>
    </div>
  );
  return href ? <Link href={href} className="alert-link">{body}</Link> : body;
}
