import { Field, inputCls, textareaCls } from "@/components/ui";

export type BookTitleFormValues = {
  id?: string;
  title?: string;
  author?: string | null;
  code?: string | null;
  isbn?: string | null;
  publisher?: string | null;
  publishYear?: number | null;
  category?: string | null;
  classification?: string | null;
  shelfLocation?: string | null;
  language?: string | null;
  description?: string | null;
};

export function TitleFields({ item }: { item?: BookTitleFormValues }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label="Nhan đề *">
        <input name="title" defaultValue={item?.title ?? ""} required className={inputCls} placeholder="Vd: Toán học 10" />
      </Field>
      <Field label="Tác giả">
        <input name="author" defaultValue={item?.author ?? ""} className={inputCls} placeholder="Vd: Nguyễn Văn A" />
      </Field>
      <Field label="Mã đầu sách">
        <input name="code" defaultValue={item?.code ?? ""} className={inputCls} placeholder="Vd: SGK-TOAN10" />
      </Field>
      <Field label="ISBN (10 hoặc 13 ký tự)">
        <input name="isbn" defaultValue={item?.isbn ?? ""} className={inputCls} placeholder="Vd: 9786040123456" />
      </Field>
      <Field label="Nhà xuất bản">
        <input name="publisher" defaultValue={item?.publisher ?? ""} className={inputCls} placeholder="Vd: NXB Giáo dục" />
      </Field>
      <Field label="Năm xuất bản">
        <input name="publishYear" type="number" min="1000" defaultValue={item?.publishYear ?? ""} className={inputCls} placeholder="2025" />
      </Field>
      <Field label="Thể loại">
        <input name="category" defaultValue={item?.category ?? ""} className={inputCls} placeholder="Vd: Sách giáo khoa, Văn học..." />
      </Field>
      <Field label="Ký hiệu phân loại / DDC">
        <input name="classification" defaultValue={item?.classification ?? ""} className={inputCls} placeholder="Vd: 510" />
      </Field>
      <Field label="Vị trí kệ">
        <input name="shelfLocation" defaultValue={item?.shelfLocation ?? ""} className={inputCls} placeholder="Vd: Kệ A2 - Ngăn 3" />
      </Field>
      <Field label="Ngôn ngữ">
        <input name="language" defaultValue={item?.language ?? ""} className={inputCls} placeholder="Vd: Tiếng Việt" />
      </Field>
      <Field label="Ghi chú biên mục" className="sm:col-span-2">
        <textarea name="description" rows={3} defaultValue={item?.description ?? ""} className={textareaCls} />
      </Field>
    </div>
  );
}
