import { Field, inputCls, kindLabel } from "@/components/ui";

export type BorrowerFormValues = {
  id?: string;
  studentId?: string | null;
  code?: string;
  name?: string;
  className?: string | null;
  kind?: string;
  cardActive?: boolean;
  expiresOn?: Date | string | null;
};

export function BorrowerFields({ b }: { b?: BorrowerFormValues }) {
  const expiresValue = b?.expiresOn ? new Date(b.expiresOn).toISOString().slice(0, 10) : "";

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {!b?.studentId ? (
        <>
          <Field label="Mã thẻ *">
            <input name="cardCode" defaultValue={b?.code ?? ""} required className={inputCls} placeholder="Vd: CB-001 hoặc KHACH-01" />
          </Field>
          <Field label="Họ tên *">
            <input name="fullName" defaultValue={b?.name ?? ""} required className={inputCls} placeholder="Nguyễn Văn A" />
          </Field>
          <Field label="Lớp / Đơn vị">
            <input name="classLabel" defaultValue={b?.className ?? ""} className={inputCls} placeholder="Vd: Tổ Toán, Lớp 10A1..." />
          </Field>
        </>
      ) : (
        <div className="rounded-lg border bg-slate-50 p-3 text-xs text-slate-600 sm:col-span-2">
          Thẻ liên kết Danh bạ học sinh: <b>{b.name}</b> ({b.code}
          {b.className ? ` · ${b.className}` : ""}). Họ tên, mã và lớp đồng bộ tự động từ Danh bạ.
        </div>
      )}

      <Field label="Nhóm bạn đọc *">
        <select name="kind" defaultValue={b?.kind ?? "STUDENT"} className={inputCls}>
          {Object.entries(kindLabel).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Hạn thẻ">
        <input type="date" name="expiresOn" defaultValue={expiresValue} className={inputCls} />
      </Field>

      <div className="sm:col-span-2">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" name="active" defaultChecked={b?.cardActive ?? true} />
          Thẻ đang hoạt động
        </label>
      </div>
    </div>
  );
}
