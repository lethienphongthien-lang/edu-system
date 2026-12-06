import Link from "next/link";
import { BookMarked, Plus } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import { Badge, btnPrimaryCls, btnSecondaryCls, Card, dateShort, Empty, inputCls, Notice, SearchBar, Table, Title } from "@/components/ui";

type Search = { q?: string; state?: string; page?: string; ok?: string; error?: string };
type Hold = {
  id: string; titleId: string; borrowerId: string; title: string; name: string; code: string;
  status: string; createdAt: Date; expiresAt: Date | null; position: number | null;
};

export default async function HoldsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await requireViewer("/dat-truoc");
  const sp = await searchParams;
  const manage = canManage(viewer);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const state = sp.state === "history" ? "history" : sp.state === "all" ? "all" : "waiting";
  const parsedPage = Number(sp.page);
  const page = Number.isInteger(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;
  const data = await rows<Hold>(
    `WITH queue AS (
      SELECT id, row_number() OVER (PARTITION BY "bookTitleId" ORDER BY "createdAt",id)::int AS position
      FROM library."Hold" WHERE status = 'WAITING' AND ("expiresAt" IS NULL OR "expiresAt" > now())
    ) SELECT h.id,h."bookTitleId" "titleId",h."borrowerId",t.title,b.name,b.code,h."createdAt",h."expiresAt",q.position,
      CASE WHEN h.status = 'WAITING' AND q.position IS NULL THEN 'EXPIRED' ELSE h.status END AS status
      FROM library."Hold" h JOIN library."LibraryBookTitle" t ON t.id = h."bookTitleId"
      JOIN library."BorrowerView" b ON b.id = h."borrowerId" LEFT JOIN queue q ON q.id = h.id
      WHERE ($3::bool OR b."studentId" = $4 OR b.id = $5)
        AND ($1 = '' OR concat_ws(' ',t.title,b.name,b.code) ILIKE '%' || $1 || '%')
        AND ($6 = 'all' OR ($6 = 'waiting' AND q.position IS NOT NULL) OR ($6 = 'history' AND q.position IS NULL))
      ORDER BY h."createdAt" DESC, h.id LIMIT 31 OFFSET $2`,
    [q, (page - 1) * 30, manage, viewer.studentId, viewer.borrowerId, state],
  );

  return (
    <div className="space-y-4">
      <Title right={<Link href={manage ? "/dat-truoc/them" : "/dau-sach"} className={btnPrimaryCls}>
        {manage ? <Plus className="size-4" /> : <BookMarked className="size-4" />}
        {manage ? "Tạo lượt đặt trước" : "Tìm sách để đặt"}
      </Link>}>{manage ? "Đặt trước" : "Đặt trước của tôi"}</Title>
      <Notice ok={sp.ok} error={sp.error} />
      <Card>
        <SearchBar action="/dat-truoc" q={q} placeholder={manage ? "Nhan đề, tên bạn đọc hoặc mã thẻ" : "Nhan đề"}>
          <select name="state" aria-label="Tình trạng lượt đặt" defaultValue={state} className={inputCls + " sm:w-48"}>
            <option value="waiting">Đang chờ</option><option value="history">Đã đóng</option><option value="all">Tất cả</option>
          </select>
        </SearchBar>
      </Card>
      {data.length ? (
        <Table head={["Đầu sách", ...(manage ? ["Bạn đọc"] : []), "Trạng thái", "Ngày đặt", "Hạn giữ lượt", "Thao tác"]}>
          {data.slice(0, 30).map((hold) => (
            <tr key={hold.id}>
              <td><Link className="font-medium text-orange-700 hover:underline" href={"/dau-sach/" + hold.titleId}>{hold.title}</Link></td>
              {manage && <td><Link className="hover:underline" href={"/ban-doc/" + hold.borrowerId}>{hold.name}</Link><div className="font-mono text-xs text-slate-500">{hold.code}</div></td>}
              <td><Badge code={hold.status} />{hold.position !== null && <div className="text-xs text-slate-500">Thứ {hold.position} trong hàng chờ</div>}</td>
              <td>{dateShort(hold.createdAt)}</td><td>{dateShort(hold.expiresAt)}</td>
              <td><Link data-row className={btnSecondaryCls} href={"/dat-truoc/" + hold.id}>Chi tiết</Link></td>
            </tr>
          ))}
        </Table>
      ) : <Card><Empty message="Không có lượt đặt trước phù hợp." /></Card>}
      <Pagination page={page} hasNext={data.length > 30} path="/dat-truoc" params={{ q: q || undefined, state }} />
    </div>
  );
}
