import Link from "next/link";
import { notFound } from "next/navigation";
import { FileDown, ScanBarcode } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import { Badge, btnPrimaryCls, btnSecondaryCls, Card, dateShort, Empty, Field, Hidden, inputCls, Notice, Op, Table, Title } from "@/components/ui";

type Search = { page?: string; ok?: string; error?: string };
type Session = { id: string; label: string; createdAt: Date; closedAt: Date | null; expected: number; seen: number };
type Copy = { id: string; barcode: string; title: string; status: string };

export default async function InventoryDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Search>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const path = "/kiem-ke/" + encodeURIComponent(id);
  await requireManager(path);
  const value = Number(sp.page);
  const page = Number.isInteger(value) ? Math.min(Math.max(value, 1), 10000) : 1;
  const [[session], missing] = await Promise.all([
    rows<Session>(`SELECT inv.id, inv.label, inv."createdAt", inv."closedAt",
        count(i."copyId")::int expected, count(i."seenAt")::int seen
      FROM library."Inventory" inv LEFT JOIN library."InventoryItem" i ON i."inventoryId"=inv.id
      WHERE inv.id=$1 GROUP BY inv.id`, [id]),
    rows<Copy>(`SELECT c.id, c."copyCode" barcode, t.title, i."expectedStatus" status
      FROM library."InventoryItem" i JOIN library."LibraryBookCopy" c ON c.id=i."copyId"
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
      WHERE i."inventoryId"=$1 AND i."seenAt" IS NULL ORDER BY c."copyCode" LIMIT 31 OFFSET $2`, [id, (page - 1) * 30]),
  ]);
  if (!session) notFound();

  return (
    <div className="space-y-4">
      <Title description={"Đã ghi nhận " + session.seen + " / " + session.expected + " bản sao · " +
        (session.closedAt ? "Đóng ngày " + dateShort(session.closedAt) : "Đang mở")}
        right={<Link className={btnSecondaryCls} href="/kiem-ke">Quay lại danh sách</Link>}>{session.label}</Title>
      <Notice ok={sp.ok} error={sp.error} />
      {!session.closedAt && <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Quét bản sao">
          <Op op="scanInventory" returnTo={path} className="space-y-3">
            <Hidden name="id" value={id} />
            <Field label="Mã vạch"><input name="barcode" className={inputCls} required autoFocus /></Field>
            <button className={btnPrimaryCls}><ScanBarcode className="size-4" /> Ghi nhận</button>
          </Op>
        </Card>
        <Card title="Kết thúc kiểm kê">
          <Op op="closeInventory" returnTo={path} className="space-y-3">
            <Hidden name="id" value={id} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" required /> Xác nhận kết thúc đợt</label>
            <button className={btnSecondaryCls}>Đóng đợt kiểm kê</button>
          </Op>
        </Card>
      </div>}
      <Card title="Bản sao chưa ghi nhận" action={<a className={btnSecondaryCls} href={"/api/export?kind=inventory&id=" + encodeURIComponent(id)}>
        <FileDown className="size-4" /> CSV đối chiếu
      </a>}>
        {missing.length ? <Table bare head={["Mã vạch", "Đầu sách", "Tình trạng đầu kỳ"]}>
          {missing.slice(0, 30).map((copy) => <tr key={copy.id}>
            <td><Link data-row className="font-mono text-orange-700 hover:underline" href={"/ban-sao/" + copy.id}>{copy.barcode}</Link></td>
            <td>{copy.title}</td><td><Badge code={copy.status} /></td>
          </tr>)}
        </Table> : <Empty message="Không còn bản sao chưa ghi nhận trên trang này." />}
        <Pagination page={page} hasNext={missing.length > 30} path={path} total={session.expected - session.seen} />
      </Card>
    </div>
  );
}
