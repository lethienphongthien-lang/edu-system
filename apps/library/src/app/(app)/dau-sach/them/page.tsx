import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { btnPrimaryCls, btnSecondaryCls, Card, Notice, Op, Title } from "@/components/ui";
import { TitleFields } from "../title-fields";

export default async function NewTitlePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireManager("/dau-sach/them");
  const sp = await searchParams;

  return (
    <div className="space-y-4">
      <Title
        description="Khai báo thông tin biên mục đầu sách mới trước khi nhập bản sao."
        right={
          <Link href="/dau-sach" className={btnSecondaryCls}>
            Quay lại danh sách
          </Link>
        }
      >
        Thêm đầu sách mới
      </Title>

      <Notice error={sp.error} />

      <Card mobile="flat">
        <Op op="saveTitle" returnTo="/dau-sach/__ID__" errorTo="/dau-sach/them" className="space-y-4">
          <TitleFields />
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <button type="submit" className={btnPrimaryCls}>
              Lưu đầu sách
            </button>
            <Link href="/dau-sach" className={btnSecondaryCls}>
              Hủy
            </Link>
          </div>
        </Op>
      </Card>
    </div>
  );
}
