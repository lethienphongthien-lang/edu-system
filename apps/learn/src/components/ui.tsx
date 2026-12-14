import Link from "next/link";
import { ConfirmButton } from "./ConfirmButton";
import { Topbar, type Crumb } from "./topbar";

const FLASH: Record<string, string> = {
  "nhap-mau": "Đã nhập học liệu. Mở cài đặt từng mô-đun để hiện cho học sinh.",
  "tao-mon": "Đã tạo môn học. Hãy thêm nội dung bên dưới.", "xoa-mon": "Đã xoá môn học.",
  "tao-mo-dun": "Đã tạo mô-đun. Hãy thêm nội dung đầu tiên.", "xoa-mo-dun": "Đã xoá mô-đun.",
  "xoa-muc": "Đã xoá.", "them": "Đã thêm.", "luu": "Đã lưu.", "nhap-the": "Đã thêm các thẻ.",
  "tao-lop": "Đã tạo lớp. Hãy cho học sinh quét mã QR hoặc thêm tài khoản.", "xoa-lop": "Đã xoá lớp.", "xoa-hs": "Đã xoá học sinh.",
};

/** Thông báo sau khi thao tác (qua ?ok=…). */
export function Flash({ ok, extra }: { ok?: string; extra?: string }) {
  const msg = ok && FLASH[ok];
  if (!msg) return null;
  return <div className="ui-flash" role="status">✓ {msg}{extra ? ` ${extra}` : ""}</div>;
}

export function PageHeader({ crumbs, title, sub, actions, home }: { crumbs?: Crumb[]; title: string; sub?: string; actions?: React.ReactNode; home?: boolean }) {
  return (
    <>
      <Topbar crumbs={home ? [["Trang chủ", "/"], ["Tổng quan"]] : [["Giáo viên", "/gv"], ...(crumbs?.length ? crumbs : [[title] as Crumb])]} />
      <header className="ui-head">
        <div className="ui-head-row">
          <div><h1>{title}</h1>{sub && <p className="ui-sub">{sub}</p>}</div>
          {actions && <div className="vx-row">{actions}</div>}
        </div>
      </header>
    </>
  );
}

export function Tabs({ items, active }: { items: [key: string, label: string, href: string][]; active: string }) {
  return (
    <nav className="ui-tabs" aria-label="Mục">
      {items.map(([k, l, h]) => <Link key={k} href={h} className={k === active ? "on" : ""} aria-current={k === active ? "page" : undefined}>{l}</Link>)}
    </nav>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="ui-empty"><b>{title}</b>{children && <p>{children}</p>}{action}</div>;
}

/** Nút xoá trong form: hỏi xác nhận trước khi gửi. */
export function DeleteForm({ action, confirm, label = "Xoá", small }: { action: () => Promise<void>; confirm: string; label?: string; small?: boolean }) {
  return <form action={action}><ConfirmButton message={confirm} className={`vx-btn ghost vx-danger${small ? " sm" : ""}`}>{label}</ConfirmButton></form>;
}
