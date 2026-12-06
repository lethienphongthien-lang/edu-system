import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { btnPrimaryCls, btnSecondaryCls, Card, Hidden, Notice, Op, Title } from "@/components/ui";
import { BorrowerFields, type BorrowerFormValues } from "../../borrower-fields";

export default async function EditBorrowerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireManager(`/ban-doc/${id}/sua`);

  const [borrower] = await rows<BorrowerFormValues>(
    'SELECT * FROM library."BorrowerView" WHERE id=$1',
    [id],
  );
  if (!borrower) notFound();

  return (
    <div className="space-y-4">
      <Title
        description={`Cập nhật thông tin thẻ cho ${borrower.name} (${borrower.code})`}
        right={
          <Link href={`/ban-doc/${id}`} className={btnSecondaryCls}>
            Quay lại chi tiết
          </Link>
        }
      >
        Sửa thẻ bạn đọc
      </Title>

      <Notice error={sp.error} />

      <Card mobile="flat">
        <Op op="saveBorrower" returnTo={`/ban-doc/${id}`} errorTo={`/ban-doc/${id}/sua`} className="space-y-4">
          <Hidden name="id" value={id} />
          <BorrowerFields b={borrower} />
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <button type="submit" className={btnPrimaryCls}>
              Lưu thay đổi
            </button>
            <Link href={`/ban-doc/${id}`} className={btnSecondaryCls}>
              Hủy
            </Link>
          </div>
        </Op>
      </Card>
    </div>
  );
}
