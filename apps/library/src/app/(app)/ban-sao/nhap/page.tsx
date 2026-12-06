import Link from "next/link";
import { Barcode, Plus } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  Empty,
  Field,
  inputCls,
  Notice,
  Op,
  textareaCls,
  Title,
} from "@/components/ui";

export default async function ImportCopiesPage({
  searchParams,
}: {
  searchParams: Promise<{ titleId?: string; error?: string }>;
}) {
  await requireManager("/ban-sao/nhap");
  const sp = await searchParams;
  const titleId = String(sp.titleId ?? "").trim().slice(0, 100);

  const titles = await rows<{ id: string; title: string; code: string | null }>(
    `SELECT id, title, code FROM library."LibraryBookTitle" ORDER BY title LIMIT 300`,
  );

  const returnTo = titleId ? `/dau-sach/${encodeURIComponent(titleId)}` : "/ban-sao";
  const errorTo = titleId ? `/ban-sao/nhap?titleId=${encodeURIComponent(titleId)}` : "/ban-sao/nhap";

  return (
    <div className="space-y-4">
      <Title
        description="Nhập hàng loạt mã vạch hoặc số đăng ký cá biệt cho một đầu sách (tối đa 100 mã mỗi lần)."
        right={
          <Link href={titleId ? `/dau-sach/${encodeURIComponent(titleId)}` : "/ban-sao"} className={btnSecondaryCls}>
            Quay lại
          </Link>
        }
      >
        Nhập bản sao vào kho
      </Title>

      <Notice error={sp.error} />

      <Card mobile="flat">
        {titles.length ? (
          <Op op="addCopies" returnTo={returnTo} errorTo={errorTo} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Đầu sách *">
                <select name="titleId" defaultValue={titleId} required className={inputCls}>
                  <option value="">-- Chọn đầu sách --</option>
                  {titles.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code ? `[${t.code}] ` : ""}
                      {t.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Chế độ phục vụ *">
                <select name="status" className={inputCls}>
                  <option value="AVAILABLE">Cho mượn về nhà</option>
                  <option value="REFERENCE">Chỉ đọc tại chỗ</option>
                </select>
              </Field>
              <Field label="Mã vạch / Số ĐKCB (mỗi dòng hoặc dấu phẩy một mã) *" className="sm:col-span-2">
                <textarea
                  name="barcodes"
                  rows={5}
                  required
                  placeholder={"TV-000101\nTV-000102\nTV-000103"}
                  className={`${textareaCls} font-mono`}
                />
              </Field>
              <Field label="Ngày nhập">
                <input type="date" name="acquiredOn" className={inputCls} />
              </Field>
              <Field label="Nguồn bổ sung">
                <input name="source" placeholder="Mua mới, biếu tặng, chuyển kho..." className={inputCls} />
              </Field>
              <Field label="Đơn giá (đồng)">
                <input name="cost" type="number" min="0" placeholder="0" className={inputCls} />
              </Field>
              <Field label="Tình trạng ban đầu">
                <input name="condition" placeholder="Mới, tốt, cần bọc bìa..." className={inputCls} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <button type="submit" className={btnPrimaryCls}>
                <Barcode className="size-4" />
                Nhập kho bản sao
              </button>
              <Link href="/ban-sao" className={btnSecondaryCls}>
                Hủy
              </Link>
            </div>
          </Op>
        ) : (
          <Empty
            message="Chưa có đầu sách nào. Hãy tạo đầu sách trước khi nhập bản sao."
            action={
              <Link href="/dau-sach/them" className={btnPrimaryCls}>
                <Plus className="size-4" />
                Thêm đầu sách
              </Link>
            }
          />
        )}
      </Card>
    </div>
  );
}
