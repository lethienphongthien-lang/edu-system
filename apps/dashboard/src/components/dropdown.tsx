"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Menu thả xuống: bấm nút để mở, bấm ra ngoài hoặc nhấn Esc để đóng. Nội dung (kể cả form đăng xuất) do máy chủ truyền vào. */
export function Dropdown({ trigger, label, className, btnClassName, align = "right", children }: { trigger: ReactNode; label: string; className?: string; btnClassName?: string; align?: "left" | "right"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div className={`dd ${className ?? ""}`} ref={ref}>
      <button type="button" className={`dd-btn${btnClassName ? ` ${btnClassName}` : ""}`} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        {trigger}
        <svg className={`chev${open ? " up" : ""}`} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open ? <div className={`dd-panel${align === "left" ? " left" : ""}`} role="menu" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>{children}</div> : null}
    </div>
  );
}
