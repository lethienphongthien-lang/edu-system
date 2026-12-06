import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine, CalendarPlus } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  DispositionSelect,
  Hidden,
  Notice,
  Op,
  Table,
  Title,
} from "@/components/ui";

type LoanDetail = {
  id: string;
  loanCode: string | null;
  borrowerId: string;
  borrowedDate: Date;
  dueDate: Date;
  returnedDate: Date | null;
  renewalCount: number;
  status: string;
  note: string | null;
  name: string;
  code: string;
  className: string | null;
  overdue: boolean;
};

type LoanItemRow = {
  id: string;
  copyId: string;
  titleId: string;
  barcode: string;
  title: string;
  status: string;
  returnedDate: Date | null;
  note: string | null;
};

export default async function LoanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const viewer = await requireViewer(`/phieu-muon/${id}`);
  const manage = canManage(viewer);

  const [loan] = await rows<LoanDetail>(
    `SELECT l.*, b.name, b.code, b."className",
        (l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC') AS overdue
      FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      WHERE l.id=$1 AND ($2::bool OR b."studentId"=$3 OR b.id=$4)`,
    [id, manage, viewer.studentId, viewer.borrowerId],
  );
  if (!loan) notFound();

  const items = await rows<LoanItemRow>(
    `SELECT i.id, c.id AS "copyId", t.id AS "titleId", c."copyCode" AS barcode, t.title, i.status, i."returnedDate", i.note
      FROM library."LibraryLoanItem" i
      JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId"
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
      WHERE i."loanId"=$1
      ORDER BY i."createdAt", i.id`,
    [id],
  );

  const hasOpenItems = items.some((i) => ["BORROWED", "OVERDUE"].includes(i.status));

  return (
    <div className="space-y-4">
      <Title
        description={`Bạn đọc: ${loan.name} (${loan.code})${loan.className ? ` · ${loan.className}` : ""}`}
        right={
          <>
            {manage && (
              <Link href={`/ban-doc/${loan.borrowerId}`} className={btnSecondaryCls}>
                Hồ sơ bạn đọc
              </Link>
            )}
            {hasOpenItems && (
              <Op op="renew" returnTo={`/phieu-muon/${id}`} errorTo={`/phieu-muon/${id}`}>
                <Hidden name="id" value={loan.id} />
                <button type="submit" className={btnSecondaryCls}>
                  <CalendarPlus className="size-4" />
                  Gia hạn phiếu
                </button>
              </Op>
            )}
            {manage && hasOpenItems && (
              <Op op="checkin" returnTo={`/phieu-muon/${id}`} errorTo={`/phieu-muon/${id}`}>
                <Hidden name="loanId" value={loan.id} />
                <Hidden name="disposition" value="AVAILABLE" />
                <button type="submit" className={btnPrimaryCls}>
                  <ArrowDownToLine className="size-4" />
                  Nhận trả toàn phiếu
                </button>
              </Op>
            )}
          </>
        }
      >
        Phiếu {loan.loanCode ?? "mượn sách"}
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Card title="Thông tin phiếu mượn">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Trạng thái</dt>
            <dd className="mt-0.5">
              <Badge code={loan.overdue ? "OVERDUE" : loan.status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Ngày mượn</dt>
            <dd className="mt-0.5 font-medium">{dateShort(loan.borrowedDate)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Hạn trả</dt>
            <dd className="mt-0.5 font-medium">{dateShort(loan.dueDate)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Số lần gia hạn</dt>
            <dd className="mt-0.5 font-medium">{loan.renewalCount} lần</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Ngày đóng phiếu</dt>
            <dd className="mt-0.5 font-medium">{dateShort(loan.returnedDate)}</dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs text-slate-500">Ghi chú</dt>
            <dd className="mt-0.5 font-medium">{loan.note ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card title={`Danh sách tài liệu (${items.length})`}>
        <Table bare head={["Mã vạch", "Đầu sách", "Trạng thái", "Ngày trả", ...(manage ? ["Xử lý từng cuốn"] : [])]}>
          {items.map((item) => {
            const isOpen = ["BORROWED", "OVERDUE"].includes(item.status);
            return (
              <tr key={item.id}>
                <td>
                  {manage ? (
                    <Link href={`/ban-sao/${item.copyId}`} className="font-mono text-xs font-semibold text-orange-700 hover:underline">
                      {item.barcode}
                    </Link>
                  ) : (
                    <code className="font-mono text-xs font-semibold">{item.barcode}</code>
                  )}
                </td>
                <td>
                  <Link href={`/dau-sach/${item.titleId}`} className="font-medium text-slate-900 hover:text-orange-700 hover:underline">
                    {item.title}
                  </Link>
                  {item.note && <div className="text-xs text-slate-500">{item.note}</div>}
                </td>
                <td>
                  <Badge code={item.status} />
                </td>
                <td>{dateShort(item.returnedDate)}</td>
                {manage && (
                  <td>
                    {isOpen ? (
                      <Op op="checkin" returnTo={`/phieu-muon/${id}`} errorTo={`/phieu-muon/${id}`} className="flex flex-wrap items-center gap-2">
                        <Hidden name="barcode" value={item.barcode} />
                        <div className="w-36">
                          <DispositionSelect />
                        </div>
                        <button type="submit" className={btnSecondaryCls}>
                          Xử lý
                        </button>
                      </Op>
                    ) : (
                      <span className="text-xs text-slate-400">Đã xử lý</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </Table>
      </Card>
    </div>
  );
}
