"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * - Mobile: bảng tự chuyển thành danh sách thẻ, gắn `data-label` theo tiêu đề cột.
 * - Hàng nào có `<a data-row href="...">` thì bấm vào bất kỳ vùng trống nào của hàng cũng mở trang chi tiết.
 */
export function ResponsiveTable({
  children,
  mobileLayout = "grid",
}: {
  children: React.ReactNode;
  mobileLayout?: "grid" | "stack" | "compact";
}) {
  const ref = useRef<HTMLTableElement>(null);
  const router = useRouter();

  useEffect(() => {
    const table = ref.current;
    if (!table) return;
    const label = () => {
      const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent?.trim() ?? "");
      table.querySelectorAll("tbody tr").forEach((tr) => {
        Array.from(tr.children).forEach((td, i) => {
          const heading = heads[i] ?? "";
          if (td.getAttribute("data-label") !== heading) td.setAttribute("data-label", heading);
          td.toggleAttribute("data-actions", heading === "" || heading.toLocaleLowerCase("vi-VN") === "thao tác");
        });
        const has = !!tr.querySelector("a[data-row]");
        if (has !== tr.hasAttribute("data-clickable")) {
          if (has) tr.setAttribute("data-clickable", "");
          else tr.removeAttribute("data-clickable");
        }
      });
    };
    label();
    const mo = new MutationObserver(label);
    mo.observe(table, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, []);

  function onClick(e: React.MouseEvent<HTMLTableElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input, select, textarea, label, summary, dialog, [role=button]")) return;
    const tr = target.closest("tbody tr");
    const anchor = tr?.querySelector<HTMLAnchorElement>("a[data-row]");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href) return;
    if (e.metaKey || e.ctrlKey) window.open(href, "_blank");
    else router.push(href);
  }

  return (
    <table
      ref={ref}
      onClick={onClick}
      className={`rtable w-full text-left text-sm ${
        mobileLayout === "stack" ? "rtable-stack" : mobileLayout === "compact" ? "rtable-compact" : ""
      }`}
    >
      {children}
    </table>
  );
}
