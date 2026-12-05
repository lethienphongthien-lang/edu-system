import type { Bar } from "./ui";
import { Card } from "./ui";

/** Bảng màu phân loại (thứ tự cố định, đã kiểm tra tách biệt cho người mù màu) dùng cho biểu đồ tròn. */
export const CAT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#6a4ce2", "#008a17", "#ec4647"];
/** Thang một màu (nhạt → đậm) cho các nhóm có thứ tự, ví dụ khoảng điểm. */
export const SEQ = ["#cfe8ea", "#9ccfd5", "#5fb0ba", "#2a8a99", "#0e5f6e"];
/** Xếp loại từ thấp đến cao: đỏ, cam, vàng, lục nhạt, lục. Luôn đi kèm nhãn và số. */
export const STATUS = ["#dc2626", "#ea7a1a", "#e0b100", "#5db27a", "#059669"];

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
                  <circle key={d.label} cx="85" cy="85" r={R} fill="none" stroke={colorOf(d.label, i)} strokeWidth="26" strokeDasharray={`${Math.max(len - (data.length > 1 ? 2 : 0), 0.5)} ${C}`} strokeDashoffset={-acc}>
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
