import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpFromLine, Pencil } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  kindLabel,
  Notice,
  Table,
  Title,
} from "@/components/ui";

type BorrowerDetail = {
  id: string;
  studentId: string | null;
  code: string;
  name: string;
  className: string | null;
  kind: string;
  active: boolean;
  cardActive: boolean;
  expiresOn: Date | null;
};

type LoanRow = {
  id: string;
  loanCode: string | null;
  borrowedDate: Date;
  dueDate: Date;
  returnedDate: Date | null;
  status: string;
  overdue: boolean;
  itemCount: number;
};

type HoldRow = {
  id: string;
  titleId: string;
  title: string;
  status: string;
  createdAt: Date;
  expiresAt: Date | null;
};

export default async function BorrowerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireManager(`/ban-doc/${id}`);

  const [borrower] = await rows<BorrowerDetail>(
    'SELECT * FROM library."BorrowerView" WHERE id=$1',
    [id],
  );
  if (!borrower) notFound();

  const [loans, holds, [policy]] = await Promise.all([
    rows<LoanRow>(
      `SELECT l.id, l."loanCode", l."borrowedDate", l."dueDate", l."returnedDate", l.status,
          (l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC') AS overdue,
          (SELECT count(*)::int FROM library."LibraryLoanItem" i WHERE i."loanId"=l.id) AS "itemCount"
        FROM library."LibraryLoan" l WHERE l."borrowerId"=$1
        ORDER BY l."borrowedDate" DESC, l.id LIMIT 20`,
      [id],
    ),
    rows<HoldRow>(
      `SELECT h.id, t.id AS "titleId", t.title, h."createdAt", h."expiresAt",
          CASE WHEN h.status='WAITING' AND h."expiresAt"<=now() THEN 'EXPIRED' ELSE h.status END AS status
        FROM library."Hold" h JOIN library."LibraryBookTitle" t ON t.id=h."bookTitleId"
        WHERE h."borrowerId"=$1 ORDER BY h."createdAt" DESC LIMIT 15`,
      [id],
    ),
    rows<{ maxBooks: number; loanDays: number; maxRenewals: number }>(
      'SELECT "maxBooks", "loanDays", "maxRenewals" FROM library."Policy" WHERE kind=$1',
      [borrower.kind],
    ),
  ]);

  return (
    <div className="space-y-4">
      <Title
        description={`Mã thẻ: ${borrower.code} · ${kindLabel[borrower.kind] ?? borrower.kind}${borrower.className ? ` · ${borrower.className}` : ""}`}
        right={
          <>
            <Link href={`/ban-doc/${id}/sua`} className={btnSecondaryCls}>
              <Pencil className="size-4" />
              Sửa thẻ
            </Link>
            <Link href={`/muon-tra?borrower=${encodeURIComponent(borrower.code)}`} className={btnPrimaryCls}>
              <ArrowUpFromLine className="size-4" />
              Cho mượn sách
            </Link>
          </>
        }
      >
        {borrower.name}
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Card title="Thông tin thẻ bạn đọc">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Trạng thái thẻ</dt>
            <dd className="mt-0.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  borrower.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                }`}
              >
                {borrower.active ? "Hoạt động" : "Tạm khóa"}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Nguồn hồ sơ</dt>
            <dd className="mt-0.5 font-medium">{borrower.studentId ? "Liên kết Danh bạ" : "Thẻ thủ công"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Hạn sử dụng thẻ</dt>
            <dd className="mt-0.5 font-medium">{dateShort(borrower.expiresOn)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Hạn mức quy chế</dt>
            <dd className="mt-0.5 font-medium">
              {policy ? `${policy.maxBooks} cuốn · ${policy.loanDays} ngày · ${policy.maxRenewals} lượt gia hạn` : "—"}
            </dd>
          </div>
        </dl>
      </Card>

      <Card
        title={`Lịch sử phiếu mượn (${loans.length})`}
        action={
          <Link href={`/phieu-muon?q=${encodeURIComponent(borrower.code)}`} className="text-xs font-medium text-orange-700 hover:underline">
            Xem đầy đủ
          </Link>
        }
      >
        {loans.length ? (
          <Table bare head={["Số phiếu", "Ngày mượn", "Hạn trả", "Ngày trả", "Số cuốn", "Trạng thái"]}>
            {loans.map((l) => (
              <tr key={l.id}>
                <td>
                  <Link data-row href={`/phieu-muon/${l.id}`} className="font-mono text-xs font-semibold text-orange-700 hover:underline">
                    {l.loanCode ?? "Phiếu cũ"}
                  </Link>
                </td>
                <td>{dateShort(l.borrowedDate)}</td>
                <td>{dateShort(l.dueDate)}</td>
                <td>{dateShort(l.returnedDate)}</td>
                <td>{l.itemCount} cuốn</td>
                <td>
                  <Badge code={l.overdue ? "OVERDUE" : l.status} />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty message="Bạn đọc chưa có phiếu mượn nào." />
        )}
      </Card>

      <Card title={`Lượt đặt trước (${holds.length})`}>
        {holds.length ? (
          <Table bare head={["Đầu sách", "Ngày đặt", "Hạn giữ lượt", "Trạng thái"]}>
            {holds.map((h) => (
              <tr key={h.id}>
                <td>
                  <Link data-row href={`/dau-sach/${h.titleId}`} className="font-medium text-orange-700 hover:underline">
                    {h.title}
                  </Link>
                </td>
                <td>{dateShort(h.createdAt)}</td>
                <td>{dateShort(h.expiresAt)}</td>
                <td>
                  <Badge code={h.status} />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty message="Bạn đọc chưa có lượt đặt trước nào." />
        )}
      </Card>
    </div>
  );
}
