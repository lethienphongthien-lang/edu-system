import Link from "next/link";
import { Plus } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import { btnPrimaryCls, btnSecondaryCls, Card, dateShort, Empty, Notice, Table, Title } from "@/components/ui";

type Search = { page?: string; ok?: string; error?: string };
type Session = { id: string; label: string; createdAt: Date; closedAt: Date | null; expected: number; seen: number };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireManager("/kiem-ke");
  const sp = await searchParams;
  const value = Number(sp.page);
  const page = Number.isInteger(value) ? Math.min(Math.max(value, 1), 10000) : 1;
  const [data, [open]] = await Promise.all([
    rows<Session>(`SELECT inv.id, inv.label, inv."createdAt", inv."closedAt",
        count(i."copyId")::int expected, count(i."seenAt")::int seen
      FROM library."Inventory" inv LEFT JOIN library."InventoryItem" i ON i."inventoryId"=inv.id
      GROUP BY inv.id ORDER BY inv."createdAt" DESC, inv.id LIMIT 31 OFFSET $1`, [(page - 1) * 30]),
    rows<{ id: string }>('SELECT id FROM library."Inventory" WHERE "closedAt" IS NULL'),
  ]);
  return (
    <div className="space-y-4">
      <Title right={<Link className={btnPrimaryCls} href={open ? "/kiem-ke/" + open.id : "/kiem-ke/them"}>
        {!open && <Plus className="size-4" />}{open ? "Tiếp tục đợt đang mở" : "Mở đợt kiểm kê"}
      </Link>}>Kiểm kê kho sách</Title>
      <Notice ok={sp.ok} error={sp.error} />
      {data.length ? (
        <Table head={["Đợt kiểm kê", "Ngày mở", "Đã ghi nhận", "Trạng thái", "Thao tác"]}>
          {data.slice(0, 30).map((session) => <tr key={session.id}>
            <td className="font-medium">{session.label}</td><td>{dateShort(session.createdAt)}</td>
            <td>{session.seen} / {session.expected} bản sao</td>
            <td>{session.closedAt ? "Đã đóng · " + dateShort(session.closedAt) : "Đang mở"}</td>
            <td><Link data-row className={btnSecondaryCls} href={"/kiem-ke/" + session.id}>Chi tiết</Link></td>
          </tr>)}
        </Table>
      ) : <Card><Empty message="Chưa có đợt kiểm kê." /></Card>}
      <Pagination page={page} hasNext={data.length > 30} path="/kiem-ke" />
    </div>
  );
}
