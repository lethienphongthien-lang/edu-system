import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import {
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  Hidden,
  Notice,
  Op,
  Title,
} from "@/components/ui";
import { TitleFields, type BookTitleFormValues } from "../../title-fields";

export default async function EditTitlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireManager(`/dau-sach/${id}/sua`);

  const [item] = await rows<BookTitleFormValues & { copyCount: number; holdCount: number }>(
    `SELECT t.id,t.code,t.title,t.author,t.publisher,t."publishYear",t.category,t.classification,t."shelfLocation",t.language,t.isbn,t.description,
      (SELECT count(*)::int FROM library."LibraryBookCopy" c WHERE c."bookTitleId"=t.id) AS "copyCount",
      (SELECT count(*)::int FROM library."Hold" h WHERE h."bookTitleId"=t.id) AS "holdCount"
      FROM library."LibraryBookTitle" t WHERE t.id=$1`,
    [id],
  );
  if (!item) notFound();

  const canDelete = item.copyCount === 0 && item.holdCount === 0;

  return (
    <div className="space-y-4">
      <Title
        description="Cập nhật thông tin biên mục của đầu sách."
        right={
          <Link href={`/dau-sach/${id}`} className={btnSecondaryCls}>
            Quay lại chi tiết
          </Link>
        }
      >
        Sửa đầu sách: {item.title}
      </Title>

      <Notice error={sp.error} />

      <Card mobile="flat">
        <Op op="saveTitle" returnTo={`/dau-sach/${id}`} errorTo={`/dau-sach/${id}/sua`} className="space-y-4">
          <Hidden name="id" value={id} />
          <TitleFields item={item} />
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <button type="submit" className={btnPrimaryCls}>
              Lưu thay đổi
            </button>
            <Link href={`/dau-sach/${id}`} className={btnSecondaryCls}>
              Hủy
            </Link>
          </div>
        </Op>
      </Card>

      <Card title="Xóa đầu sách">
        {canDelete ? (
          <Op op="deleteTitle" returnTo="/dau-sach" errorTo={`/dau-sach/${id}/sua`} className="space-y-3">
            <Hidden name="id" value={id} />
            <p className="text-sm text-slate-600">
              Đầu sách chưa có bản sao và chưa có lịch sử đặt trước nên có thể xóa khỏi danh mục.
            </p>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-red-700">
              <input type="checkbox" name="confirm" required />
              Tôi xác nhận muốn xóa đầu sách &ldquo;{item.title}&rdquo;
            </label>
            <div>
              <button type="submit" className={btnDangerCls}>
                Xóa đầu sách
              </button>
            </div>
          </Op>
        ) : (
          <p className="text-sm text-slate-500">
            Không thể xóa vì đầu sách đang có {item.copyCount} bản sao và {item.holdCount} lượt đặt trước trong lịch sử.
          </p>
        )}
      </Card>
    </div>
  );
}
