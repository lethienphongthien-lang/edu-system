import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Search } from "lucide-react";
import { mutate } from "@/app/actions";
import { ResponsiveTable } from "./responsive-table";

export const inputCls =
  "h-9 w-full rounded-md border bg-white px-3 text-sm text-[var(--fg)] outline-none transition focus:border-orange-500";
export const textareaCls =
  "w-full rounded-md border bg-white px-3 py-2 text-sm text-[var(--fg)] outline-none transition focus:border-orange-500";
export const btnPrimaryCls =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-coral-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-coral-700";
export const btnSecondaryCls =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50";
export const btnDangerCls =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100";

export const dateShort = (value: Date | string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(value))
    : "—";

export const fmtNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);

export const kindLabel: Record<string, string> = {
  STUDENT: "Học sinh",
  STAFF: "Nhân sự",
  GUEST: "Bạn đọc ngoài trường",
};

export const stateLabel: Record<string, string> = {
  AVAILABLE: "Sẵn sàng",
  BORROWED: "Đang mượn",
  LOST: "Mất",
  DAMAGED: "Hư hỏng",
  REFERENCE: "Đọc tại chỗ",
  WITHDRAWN: "Đã thanh lý",
  RETURNED: "Đã trả đủ",
  OVERDUE: "Quá hạn",
  PARTIALLY_RETURNED: "Trả một phần",
  WAITING: "Đang chờ",
  FULFILLED: "Đã nhận",
  CANCELED: "Đã hủy",
  EXPIRED: "Hết hạn",
};

export const dispositionChoices = [
  ["AVAILABLE", "Bình thường"],
  ["DAMAGED", "Hư hỏng"],
  ["LOST", "Báo mất"],
] as const;

export function Badge({ code }: { code: string }) {
  const tone = ["LOST", "OVERDUE", "DAMAGED"].includes(code)
    ? "bg-red-100 text-red-800"
    : ["AVAILABLE", "RETURNED", "FULFILLED"].includes(code)
      ? "bg-green-100 text-green-800"
      : ["WAITING", "PARTIALLY_RETURNED"].includes(code)
        ? "bg-amber-100 text-amber-800"
        : code === "BORROWED"
          ? "bg-blue-100 text-blue-800"
          : "bg-slate-100 text-slate-700";

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}>
      {stateLabel[code] ?? code}
    </span>
  );
}

export function Title({
  children,
  description,
  right,
}: {
  children: ReactNode;
  description?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{children}</h1>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {right && <div className="btn-row flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Card({
  children,
  className = "",
  mobile = "card",
  title,
  action,
}: {
  children: ReactNode;
  className?: string;
  mobile?: "card" | "flat";
  title?: string;
  action?: ReactNode;
}) {
  const pad = /(^|\s)p-\d/.test(className) ? "" : "p-4";
  return (
    <section className={`${mobile === "flat" ? "content-panel" : "item-card"} rounded-lg border bg-white ${pad} ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title ? <h2 className="text-base font-semibold">{title}</h2> : <span />}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 text-xs font-medium text-slate-600 ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Table({
  head,
  children,
  bare = false,
  mobileLayout = "grid",
}: {
  head: string[];
  children: ReactNode;
  bare?: boolean;
  mobileLayout?: "grid" | "stack" | "compact";
}) {
  return (
    <div className={bare ? "-mx-1 overflow-x-auto" : "content-panel overflow-x-auto rounded-lg border bg-white"}>
      <ResponsiveTable mobileLayout={mobileLayout}>
        <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr:hover]:bg-slate-50 [&_td]:px-3 [&_td]:py-2.5">{children}</tbody>
      </ResponsiveTable>
    </div>
  );
}

export function Notice({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div className="space-y-2">
      {ok && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{String(ok).slice(0, 220)}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{String(error).slice(0, 220)}</span>
        </div>
      )}
    </div>
  );
}

export function Op({
  op,
  returnTo,
  errorTo,
  children,
  className,
}: {
  op: string;
  returnTo: string;
  errorTo?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form action={mutate} className={className}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="returnTo" value={returnTo} />
      {errorTo && <input type="hidden" name="errorTo" value={errorTo} />}
      {children}
    </form>
  );
}

export function Hidden({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

export function Empty({ message = "Chưa có dữ liệu phù hợp.", action }: { message?: string; action?: ReactNode }) {
  return (
    <div className="py-8 text-center">
      <p className="text-sm text-slate-500">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function SearchBar({
  action,
  q,
  placeholder,
  children,
}: {
  action: string;
  q: string;
  placeholder: string;
  children?: ReactNode;
}) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 sm:min-w-64">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          aria-label="Tìm kiếm"
          className={`${inputCls} pl-9`}
        />
      </div>
      {children}
      <button type="submit" className={btnSecondaryCls}>
        Tìm
      </button>
    </form>
  );
}

export function DispositionSelect({ defaultValue = "AVAILABLE" }: { defaultValue?: string }) {
  return (
    <select name="disposition" defaultValue={defaultValue} aria-label="Tình trạng khi nhận trả" className={inputCls}>
      {dispositionChoices.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
