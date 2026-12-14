"use client";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";

export type Crumb = [label: string, href?: string];
const noop = () => () => {};

function Items({ crumbs }: { crumbs: Crumb[] }) {
  return crumbs.map(([label, href], i) => {
    const last = i === crumbs.length - 1;
    // Điện thoại: chỉ hiện trang hiện tại; từ sm trở lên hiện đủ đường dẫn
    return (
      <span key={i} className={`${last ? "flex" : "hidden sm:flex"} min-w-0 items-center gap-1`}>
        <ChevronRight className="hidden size-3.5 shrink-0 sm:block" aria-hidden />
        {href && !last ? <Link href={href} className="truncate hover:underline">{label}</Link> : <span className={`truncate ${last ? "crumb-now" : ""}`} aria-current={last ? "page" : undefined}>{label}</span>}
      </span>
    );
  });
}

/** Trong khung AppShell: đường dẫn nằm trên thanh đầu trang (như EduConnect). Ngoài khung (đăng nhập, chiếu QR): hiện thành một hàng riêng. */
export function Topbar({ crumbs }: { crumbs: Crumb[] }) {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const slot = ready ? document.getElementById("page-crumbs") : null;
  if (slot) return createPortal(<Items crumbs={crumbs[0]?.[0] === "Trang chủ" ? crumbs.slice(1) : crumbs} />, slot); // khung đã có sẵn "Trang chủ"
  const parent = crumbs.slice(0, -1).findLast(([, href]) => href);
  return (
    <div className="learn-topbar">
      {parent?.[1] && <Link className="learn-back" href={parent[1]} aria-label={`Quay về ${parent[0]}`}><ArrowLeft size={18} aria-hidden /></Link>}
      <nav className="learn-crumbs" aria-label="Đường dẫn"><div className="flex items-center gap-1"><Items crumbs={crumbs} /></div></nav>
    </div>
  );
}
