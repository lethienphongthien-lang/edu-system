import type { ReactNode } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { mutate } from "./actions";

export const dateShort = (value: Date | string | null | undefined) => value
  ? new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value)) : "—";
export const fmtNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);
export const kindLabel: Record<string, string> = { STUDENT: "Học sinh", STAFF: "Nhân sự", GUEST: "Bạn đọc ngoài trường" };
export const stateLabel: Record<string, string> = {
  AVAILABLE: "Sẵn sàng", BORROWED: "Đang mượn", LOST: "Mất", DAMAGED: "Hư hỏng", REFERENCE: "Đọc tại chỗ", WITHDRAWN: "Đã thanh lý",
  RETURNED: "Đã trả đủ", OVERDUE: "Quá hạn", PARTIALLY_RETURNED: "Trả một phần", WAITING: "Đang chờ", FULFILLED: "Đã nhận", CANCELED: "Đã hủy", EXPIRED: "Hết hạn",
};
export const dispositionChoices = [["AVAILABLE", "Bình thường"], ["DAMAGED", "Hư hỏng"], ["LOST", "Báo mất"]] as const;
export function Badge({ code }: { code: string }) {
  return <span className={`badge ${["LOST", "OVERDUE", "DAMAGED"].includes(code) ? "danger" : ["AVAILABLE", "RETURNED", "FULFILLED"].includes(code) ? "good" : ["WAITING","PARTIALLY_RETURNED"].includes(code) ? "warn" : ""}`}>{stateLabel[code] ?? code}</span>;
}
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label>{label}{children}</label>; }
export function Op({ op, tab, children, className }: { op: string; tab: string; children: ReactNode; className?: string }) {
  return <form action={mutate} className={className}><input type="hidden" name="op" value={op}/><input type="hidden" name="tab" value={tab}/>{children}</form>;
}
export function Hidden({ name, value }: { name: string; value: string }) { return <input type="hidden" name={name} value={value}/>; }
export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="panel"><div className="panel-head"><h2>{title}</h2>{action}</div>{children}</section>;
}
export function Table({ labels, children }: { labels: string[]; children: ReactNode }) {
  return <div className="table-wrap" tabIndex={0}><table><thead><tr>{labels.map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
export function Empty({ message = "Chưa có dữ liệu phù hợp." }: { message?: string }) { return <p className="empty">{message}</p>; }
export function SearchForm({ tab, q, placeholder, children }: { tab: string; q: string; placeholder: string; children?: ReactNode }) {
  return <form className="search-form"><Hidden name="tab" value={tab}/><label className="search-input"><Search size={17}/><input aria-label="Tìm kiếm" type="search" name="q" defaultValue={q} placeholder={placeholder}/></label>{children}<button className="button">Tìm</button></form>;
}
export function Pager({ tab, q, page, next, extra }: { tab: string; q: string; page: number; next: boolean; extra?: Record<string,string> }) {
  if (page === 1 && !next) return null;
  const href = (p: number) => `/?${new URLSearchParams({ tab, q, page: String(p), ...extra })}`;
  return <div className="pager">{page > 1 && <Link className="button small" href={href(page-1)}><ChevronLeft size={16}/> Trước</Link>}
    <span>Trang {page}</span>{next && <Link className="button small" href={href(page+1)}>Sau <ChevronRight size={16}/></Link>}</div>;
}
export function Disposition() {
  return <select name="disposition" aria-label="Tình trạng khi nhận trả">{dispositionChoices.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>;
}
