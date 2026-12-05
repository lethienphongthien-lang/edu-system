import type { Bar } from "@/lib/queries";
import { fmtDay } from "@/lib/dates";

export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="card stat">
      <div className="v">{value}</div>
      <div className="l">{label}</div>
      {note ? <div className="n">{note}</div> : null}
    </div>
  );
}

/** Thanh ngang một màu; giá trị ghi thẳng cạnh thanh nên không phụ thuộc màu. */
export function BarList({ title, bars, unit = "", decimals = 0 }: { title: string; bars: Bar[]; unit?: string; decimals?: number }) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 0);
  return (
    <div className="card">
      <h3>{title}</h3>
      {bars.length === 0 ? <p className="empty">Chưa có dữ liệu.</p> : (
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
    </div>
  );
}

export function Columns({ title, bars }: { title: string; bars: Bar[] }) {
  const max = Math.max(...bars.map((b) => b.value), 0);
  return (
    <div className="card">
      <h3>{title}</h3>
      <div className="cols">
        {bars.map((b) => (
          <div key={b.label} className="col" title={`${fmtDay(b.label)}: ${b.value}`}>
            <span className="val">{b.value}</span>
            <span className="fill" style={{ height: `${max ? (b.value / max) * 78 : 0}%` }} />
            <span className="name">{fmtDay(b.label)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
