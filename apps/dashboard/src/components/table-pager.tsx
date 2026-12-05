"use client";
import { useEffect, useRef, useState } from "react";

/** Chia trang cho bảng nằm trong cùng thẻ (.card): ẩn/hiện các dòng của tbody. Máy chủ đã ẩn sẵn các dòng ngoài trang đầu nên không bị nháy. */
export function TablePager({ size, total }: { size: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(total / size));
  useEffect(() => {
    ref.current?.closest(".card")?.querySelectorAll("tbody tr").forEach((tr, i) => tr.toggleAttribute("hidden", i < (page - 1) * size || i >= page * size));
  }, [page, size]);
  if (total <= size) return null;
  const from = (page - 1) * size + 1, to = Math.min(page * size, total);
  const nums: (number | "…")[] = [];
  for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p); else if (nums[nums.length - 1] !== "…") nums.push("…");
  return (
    <div className="pager" ref={ref}>
      <span>Hiển thị {from}–{to} / {total}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button type="button" className="pg" disabled={page === 1} onClick={() => setPage(page - 1)}>← Trước</button>
        {nums.map((n, i) => n === "…" ? <span key={`e${i}`}>…</span> : <button key={n} type="button" className={`pg${n === page ? " on" : ""}`} aria-current={n === page ? "page" : undefined} onClick={() => setPage(n)}>{n}</button>)}
        <button type="button" className="pg" disabled={page === pages} onClick={() => setPage(page + 1)}>Sau →</button>
      </span>
    </div>
  );
}
