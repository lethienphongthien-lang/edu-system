"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Link2 } from "lucide-react";
import type { AppLink } from "@edu/utils";

export function AppLinks({ links }: { links: AppLink[] }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [open]);

  if (!links.length) return null;
  return (
    <div
      ref={menuRef}
      className="relative shrink-0"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label="Liên kết hệ thống"
        aria-expanded={open}
        aria-controls="system-app-links"
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 items-center gap-1.5 rounded-md border bg-white px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        <Link2 className="size-4 text-orange-700" aria-hidden="true" />
        <span className="hidden sm:inline">Liên kết</span>
      </button>
      <nav
        id="system-app-links"
        aria-label="Ứng dụng Edu System"
        hidden={!open}
        className="absolute top-full right-0 z-30 mt-1 w-60 rounded-lg border bg-white p-1.5 shadow-lg max-sm:fixed max-sm:inset-x-2 max-sm:top-14 max-sm:w-auto"
      >
        {links.map(({ href, label, description }) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm hover:bg-slate-50">
            <span className="min-w-0">
              <span className="block font-semibold text-slate-900">{label}</span>
              <span className="block text-xs text-slate-500">{description}</span>
            </span>
            <ExternalLink className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          </a>
        ))}
      </nav>
    </div>
  );
}
