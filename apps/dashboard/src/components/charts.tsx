import type { Bar } from "./ui";
import { Card } from "./ui";

/** Màu lấy từ biến CSS (--c1..8, --s1..5, --st1..5) để có bản riêng cho giao diện sáng và tối. */
export const CAT = Array.from({ length: 8 }, (_, i) => `var(--c${i + 1})`);
/** Thang một màu cho các nhóm có thứ tự, ví dụ khoảng điểm (thấp → cao). */
export const SEQ = Array.from({ length: 5 }, (_, i) => `var(--s${i + 1})`);
/** Xếp loại từ thấp đến cao: đỏ, cam, vàng, lục nhạt, lục. Luôn đi kèm nhãn và số. */
export const STATUS = Array.from({ length: 5 }, (_, i) => `var(--st${i + 1})`);

export function Donut({ title, items, palette = "cat", centerLabel, empty = "Chưa có dữ liệu.", note }: { title: string; items: Bar[]; palette?: "cat" | "seq" | "status"; centerLabel?: string; empty?: string; note?: string }) {
  const data = items.filter((i) => i.value > 0);
  const total = data.reduce((s, i) => s + i.value, 0);
  const colors = palette === "seq" ? SEQ : palette === "status" ? STATUS : CAT;
  // Nhóm có thứ tự: màu theo vị trí của nhóm trong danh sách đầy đủ (không đổi khi một nhóm bằng 0).
  const colorOf = (label: string, i: number) => (palette === "cat" ? colors[i % colors.length] : colors[Math.min(items.findIndex((x) => x.label === label), colors.length - 1)] ?? colors[0]);
  const R = 62, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <Card title={title} note={note}>
      {total === 0 ? <p className="empty">{empty}</p> : (
        <div className="donut">
          <svg viewBox="0 0 170 170" role="img" aria-label={title}>
            <g transform="rotate(-90 85 85)">
              <circle cx="85" cy="85" r={R} fill="none" stroke="var(--line-soft)" strokeWidth="26" />
              {data.map((d, i) => {
                const len = (d.value / total) * C;
                const el = (
                  <circle key={d.label} cx="85" cy="85" r={R} fill="none" style={{ stroke: colorOf(d.label, i) }} strokeWidth="26" strokeDasharray={`${Math.max(len - (data.length > 1 ? 2 : 0), 0.5)} ${C}`} strokeDashoffset={-acc}>
                    <title>{`${d.label}: ${d.value} (${((d.value / total) * 100).toFixed(1)}%)`}</title>
                  </circle>
                );
                acc += len;
                return el;
              })}
            </g>
            <text x="85" y="82" textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--text)">{total}</text>
            <text x="85" y="102" textAnchor="middle" fontSize="11" fill="var(--text-2)">{centerLabel ?? "Tổng"}</text>
          </svg>
          <ul className="legend">
            {data.map((d, i) => (
              <li key={d.label}>
                <span className="sw" style={{ background: colorOf(d.label, i) }} />
                <span>{d.label}</span>
                <span className="val">{d.value}</span>
                <span className="pc">{((d.value / total) * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
