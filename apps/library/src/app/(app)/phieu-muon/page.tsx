import Link from "next/link";
import { Plus } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import { Tabs } from "@/components/tabs";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  Notice,
  SearchBar,
  Table,
  Title,
} from "@/components/ui";

type SP = { q?: string; state?: string; page?: string; ok?: string; error?: string };

type LoanRow = {
  id: string;
  loanCode: string | null;
  borrowedDate: Date;
  dueDate: Date;
  returnedDate: Date | null;
  renewalCount: number;
  status: string;
  name: string;
  code: string;
  className: string | null;
  overdue: boolean;
  itemCount: number;
  openCount: number;
};

export default async function LoansListPage({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await requireViewer("/phieu-muon");
  const manage = canManage(viewer);
  const sp = await searchParams;

  const q = String(sp.q ?? "").trim().slice(0, 100);
  const state = ["open", "overdue", "closed"].includes(sp.state ?? "") ? sp.state! : "";
  const parsedPage = Number(sp.page);
  const page = Number.isInteger(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;

  const data = await rows<LoanRow>(
    `SELECT l.id, l."loanCode", l."borrowedDate", l."dueDate", l."returnedDate", l."renewalCount", l.status,
        b.name, b.code, b."className",
        (l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC') AS overdue,
        (SELECT count(*)::int FROM library."LibraryLoanItem" i WHERE i."loanId"=l.id) AS "itemCount",
        (SELECT count(*)::int FROM library."LibraryLoanItem" i WHERE i."loanId"=l.id AND i.status IN ('BORROWED','OVERDUE')) AS "openCount"
      FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      WHERE ($3::bool OR b."studentId"=$4 OR b.id=$5)
        AND ($1='' OR concat_ws(' ',l."loanCode",b.code,b.name) ILIKE '%'||$1||'%')
        AND ($6='' OR ($6='open' AND l.status IN ${OPEN_LOANS})
          OR ($6='overdue' AND l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC')
          OR ($6='closed' AND l.status NOT IN ${OPEN_LOANS}))
      ORDER BY l."borrowedDate" DESC, l.id LIMIT 31 OFFSET $2`,
    [q, (page - 1) * 30, manage, viewer.studentId, viewer.borrowerId, state],
  );

  const items = data.slice(0, 30);
  const tabHref = (nextState: string) => {
    const p = new URLSearchParams();
    if (nextState) p.set("state", nextState);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/phieu-muon?${s}` : "/phieu-muon";
  };

  return (
    <div className="space-y-4">
      <Title
        description="Tra cứu lịch sử mượn trả, hạn trả và chi tiết từng bản sao trong phiếu."
        right={
          manage && (
            <Link href="/muon-tra" className={btnPrimaryCls}>
              <Plus className="size-4" />
              Lập phiếu mượn
            </Link>
          )
        }
      >
        {manage ? "Phiếu mượn" : "Phiếu mượn của tôi"}
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Tabs
        current={tabHref(state)}
        items={[
          [tabHref(""), "Tất cả"],
          [tabHref("open"), "Đang mượn"],
          [tabHref("overdue"), "Quá hạn"],
          [tabHref("closed"), "Đã đóng"],
        ]}
      />

      <Card>
        <SearchBar
          action="/phieu-muon"
          q={q}
          placeholder={manage ? "Mã phiếu, mã thẻ hoặc tên bạn đọc..." : "Tìm theo mã phiếu..."}
        >
          {state && <input type="hidden" name="state" value={state} />}
        </SearchBar>
      </Card>

      {items.length ? (
        <Table head={["Số phiếu", ...(manage ? ["Bạn đọc"] : []), "Ngày mượn", "Hạn trả", "Số cuốn", "Trạng thái", "Thao tác"]}>
          {items.map((l) => (
            <tr key={l.id}>
              <td>
                <Link data-row href={`/phieu-muon/${l.id}`} className="font-mono text-sm font-semibold text-orange-700 hover:underline">
                  {l.loanCode ?? "Phiếu cũ"}
                </Link>
                {l.renewalCount > 0 && <div className="text-xs text-slate-500">Gia hạn {l.renewalCount} lần</div>}
              </td>
              {manage && (
                <td>
                  <div className="font-medium text-slate-900">{l.name}</div>
                  <div className="text-xs text-slate-500">
                    {l.code}
                    {l.className ? ` · ${l.className}` : ""}
                  </div>
                </td>
              )}
              <td>{dateShort(l.borrowedDate)}</td>
              <td>
                <div>{dateShort(l.dueDate)}</div>
                {l.returnedDate && <div className="text-xs text-slate-500">Đóng {dateShort(l.returnedDate)}</div>}
              </td>
              <td>
                {l.openCount > 0 ? `${l.openCount} chưa trả / ${l.itemCount}` : `${l.itemCount} cuốn`}
              </td>
              <td>
                <Badge code={l.overdue ? "OVERDUE" : l.status} />
              </td>
              <td>
                <Link href={`/phieu-muon/${l.id}`} className={btnSecondaryCls}>
                  Chi tiết
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Card>
          <Empty message="Không có phiếu mượn phù hợp." />
        </Card>
      )}

      <Pagination
        page={page}
        hasNext={data.length > 30}
        path="/phieu-muon"
        params={{ q: q || undefined, state: state || undefined }}
      />
    </div>
  );
}
