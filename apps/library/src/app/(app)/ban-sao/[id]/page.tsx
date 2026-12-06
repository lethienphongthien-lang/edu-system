import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpFromLine } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { COPY_STATES, OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  Field,
  fmtNumber,
  Hidden,
  inputCls,
  Notice,
  Op,
  stateLabel,
  Table,
  Title,
} from "@/components/ui";

type CopyDetail = {
  id: string;
  bookTitleId: string;
  copyCode: string;
  status: string;
  condition: string | null;
  acquiredOn: Date | null;
  acquisitionSource: string | null;
  acquisitionCost: string | null;
  createdAt: Date;
  title: string;
  shelfLocation: string | null;
};

type LoanHistoryRow = {
  loanId: string;
  loanCode: string | null;
  borrowerId: string;
  borrowerName: string;
  borrowerCode: string;
  borrowedDate: Date;
  dueDate: Date;
  returnedDate: Date | null;
  itemStatus: string;
  open: boolean;
};

export default async function CopyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  await requireManager(`/ban-sao/${id}`);

  const [copy] = await rows<CopyDetail>(
    `SELECT c.*, t.title, t."shelfLocation"
      FROM library."LibraryBookCopy" c JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
      WHERE c.id=$1`,
    [id],
  );
  if (!copy) notFound();

  const history = await rows<LoanHistoryRow>(
    `SELECT l.id AS "loanId", l."loanCode", b.id AS "borrowerId", b.name AS "borrowerName", b.code AS "borrowerCode",
        l."borrowedDate", l."dueDate", i."returnedDate", i.status AS "itemStatus",
        (l.status IN ${OPEN_LOANS} AND i.status IN ('BORROWED','OVERDUE')) AS open
      FROM library."LibraryLoanItem" i
      JOIN library."LibraryLoan" l ON l.id=i."loanId"
      JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      WHERE i."bookCopyId"=$1
      ORDER BY l."borrowedDate" DESC, i.id DESC LIMIT 20`,
    [id],
  );

  const activeLoan = history.find((h) => h.open);

  return (
    <div className="space-y-4">
      <Title
        description={`Thuộc đầu sách: ${copy.title}`}
        right={
          <>
            <Link href={`/dau-sach/${copy.bookTitleId}`} className={btnSecondaryCls}>
              Xem đầu sách
            </Link>
            {copy.status === "AVAILABLE" && (
              <Link href={`/muon-tra?barcode=${encodeURIComponent(copy.copyCode)}`} className={btnPrimaryCls}>
                <ArrowUpFromLine className="size-4" />
                Cho mượn bản sao này
              </Link>
            )}
          </>
        }
      >
        Bản sao {copy.copyCode}
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Thông tin bản sao">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Mã vạch / ĐKCB</dt>
              <dd className="mt-0.5 font-mono font-semibold">{copy.copyCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Trạng thái hiện tại</dt>
              <dd className="mt-0.5">
                <Badge code={copy.status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Vị trí kệ</dt>
              <dd className="mt-0.5 font-medium">{copy.shelfLocation ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tình trạng vật lý</dt>
              <dd className="mt-0.5 font-medium">{copy.condition ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Nguồn bổ sung</dt>
              <dd className="mt-0.5 font-medium">{copy.acquisitionSource ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Ngày nhập</dt>
              <dd className="mt-0.5 font-medium">{dateShort(copy.acquiredOn)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Đơn giá</dt>
              <dd className="mt-0.5 font-medium">
                {copy.acquisitionCost ? `${fmtNumber(Number(copy.acquisitionCost))} đ` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Ngày tạo hồ sơ</dt>
              <dd className="mt-0.5 font-medium">{dateShort(copy.createdAt)}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Cập nhật trạng thái & tình trạng">
          {copy.status === "BORROWED" ? (
            <div className="space-y-3 text-sm text-slate-600">
              <p>
                Bản sao này đang được mượn. Hãy thực hiện nhận trả ở phiếu mượn hoặc quầy nhận trả trước khi đổi trạng thái khác.
              </p>
              {activeLoan && (
                <div className="rounded-lg border bg-slate-50 p-3">
                  <div className="font-medium text-slate-900">
                    Đang mượn bởi: {activeLoan.borrowerName} ({activeLoan.borrowerCode})
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Phiếu {activeLoan.loanCode ?? "—"} · Hạn trả {dateShort(activeLoan.dueDate)}
                  </div>
                  <div className="mt-2">
                    <Link href={`/phieu-muon/${activeLoan.loanId}`} className={btnPrimaryCls}>
                      Mở phiếu mượn để nhận trả
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Op op="copyState" returnTo={`/ban-sao/${id}`} errorTo={`/ban-sao/${id}`} className="space-y-3">
              <Hidden name="id" value={copy.id} />
              <Field label="Trạng thái phục vụ">
                <select name="status" defaultValue={copy.status} className={inputCls}>
                  {COPY_STATES.filter((s) => s !== "BORROWED").map((s) => (
                    <option key={s} value={s}>
                      {stateLabel[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ghi chú tình trạng vật lý">
                <input name="condition" defaultValue={copy.condition ?? ""} placeholder="Mới, rách gáy, mất trang..." className={inputCls} />
              </Field>
              <button type="submit" className={btnPrimaryCls}>
                Lưu thay đổi
              </button>
            </Op>
          )}
        </Card>
      </div>

      <Card title={`Lịch sử mượn trả (${history.length})`}>
        {history.length ? (
          <Table bare head={["Phiếu mượn", "Bạn đọc", "Ngày mượn", "Hạn trả", "Ngày trả", "Trạng thái"]}>
            {history.map((h) => (
              <tr key={`${h.loanId}-${h.borrowedDate.toISOString()}`}>
                <td>
                  <Link data-row href={`/phieu-muon/${h.loanId}`} className="font-mono text-xs font-semibold text-orange-700 hover:underline">
                    {h.loanCode ?? "Phiếu cũ"}
                  </Link>
                </td>
                <td>
                  <Link href={`/ban-doc/${h.borrowerId}`} className="font-medium hover:text-orange-700 hover:underline">
                    {h.borrowerName}
                  </Link>
                  <div className="font-mono text-xs text-slate-500">{h.borrowerCode}</div>
                </td>
                <td>{dateShort(h.borrowedDate)}</td>
                <td>{dateShort(h.dueDate)}</td>
                <td>{dateShort(h.returnedDate)}</td>
                <td>
                  <Badge code={h.itemStatus} />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty message="Bản sao này chưa có lịch sử mượn trả." />
        )}
      </Card>
    </div>
  );
}
