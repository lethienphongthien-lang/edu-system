import Link from "next/link";
import { notFound } from "next/navigation";
import { canManage, requireViewer } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Badge, btnDangerCls, btnSecondaryCls, Card, dateShort, Hidden, Notice, Op, Title } from "@/components/ui";

type Hold = {
  titleId: string; borrowerId: string; title: string; name: string; code: string;
  status: string; createdAt: Date; expiresAt: Date | null; closedAt: Date | null; position: number | null;
};

export default async function HoldDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const path = "/dat-truoc/" + encodeURIComponent(id);
  const viewer = await requireViewer(path);
  const manage = canManage(viewer);
  const [hold] = await rows<Hold>(
    `SELECT h."bookTitleId" "titleId",h."borrowerId",t.title,b.name,b.code,h."createdAt",h."expiresAt",h."closedAt",
      CASE WHEN h.status='WAITING' AND h."expiresAt"<=now() THEN 'EXPIRED' ELSE h.status END status,
      CASE WHEN h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now()) THEN (
        SELECT count(*)::int FROM library."Hold" q WHERE q."bookTitleId"=h."bookTitleId" AND q.status='WAITING'
          AND (q."expiresAt" IS NULL OR q."expiresAt">now()) AND (q."createdAt",q.id)<=(h."createdAt",h.id)
      ) END position
    FROM library."Hold" h JOIN library."LibraryBookTitle" t ON t.id=h."bookTitleId"
    JOIN library."BorrowerView" b ON b.id=h."borrowerId"
    WHERE h.id=$1 AND ($2::bool OR b."studentId"=$3 OR b.id=$4)`,
    [id, manage, viewer.studentId, viewer.borrowerId],
  );
  if (!hold) notFound();

  return (
    <div className="space-y-4">
      <Title right={<Link className={btnSecondaryCls} href="/dat-truoc">Quay lại danh sách</Link>}>Chi tiết lượt đặt trước</Title>
      <Notice ok={sp.ok} error={sp.error} />
      <Card title={hold.title} action={<Link className={btnSecondaryCls} href={"/dau-sach/" + hold.titleId}>Xem đầu sách</Link>}>
        <dl className="grid gap-4 sm:grid-cols-3">
          {manage && <div><dt className="text-sm text-slate-500">Bạn đọc</dt><dd><Link className="text-orange-700 hover:underline" href={"/ban-doc/" + hold.borrowerId}>
            {hold.name} · {hold.code}
          </Link></dd></div>}
          <div><dt className="text-sm text-slate-500">Trạng thái</dt><dd><Badge code={hold.status} /></dd></div>
          <div><dt className="text-sm text-slate-500">Ngày đặt</dt><dd>{dateShort(hold.createdAt)}</dd></div>
          <div><dt className="text-sm text-slate-500">Hạn giữ lượt</dt><dd>{dateShort(hold.expiresAt)}</dd></div>
          {hold.position !== null && <div><dt className="text-sm text-slate-500">Vị trí trong hàng chờ</dt><dd>{hold.position}</dd></div>}
          {hold.closedAt && <div><dt className="text-sm text-slate-500">Ngày đóng</dt><dd>{dateShort(hold.closedAt)}</dd></div>}
        </dl>
      </Card>
      {hold.status === "WAITING" && <Card title="Hủy lượt đặt trước">
        <Op op="cancelHold" returnTo={path} className="space-y-3">
          <Hidden name="id" value={id} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" required /> Xác nhận hủy lượt đặt</label>
          <button className={btnDangerCls}>Hủy lượt đặt</button>
        </Op>
      </Card>}
    </div>
  );
}
