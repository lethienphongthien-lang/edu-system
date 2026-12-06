import Link from "next/link";
import { Plus } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { BORROWER_KINDS, OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  inputCls,
  kindLabel,
  Notice,
  SearchBar,
  Table,
  Title,
} from "@/components/ui";

type SP = { q?: string; kind?: string; page?: string; ok?: string; error?: string };

type ReaderRow = {
  id: string;
  studentId: string | null;
  name: string;
  code: string;
  className: string | null;
  kind: string;
  active: boolean;
  expiresOn: Date | null;
  openLoans: number;
};

export default async function BorrowersListPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireManager("/ban-doc");
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 100);
  const kind = BORROWER_KINDS.some((k) => k === sp.kind) ? sp.kind! : "";
  const parsedPage = Number(sp.page);
  const page = Number.isInteger(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;

  const data = await rows<ReaderRow>(
    `SELECT b.id, b."studentId", b.name, b.code, b."className", b.kind, b.active, b."expiresOn",
        (SELECT count(*)::int FROM library."LibraryLoan" l WHERE l."borrowerId"=b.id AND l.status IN ${OPEN_LOANS}) AS "openLoans"
      FROM library."BorrowerView" b
      WHERE ($3='' OR b.kind=$3)
        AND ($1='' OR concat_ws(' ',b.name,b.code,b."className") ILIKE '%'||$1||'%')
      ORDER BY b.name, b.id LIMIT 31 OFFSET $2`,
    [q, (page - 1) * 30, kind],
  );

  const items = data.slice(0, 30);

  return (
    <div className="space-y-4">
      <Title
        description="Quản lý thẻ bạn đọc, nhóm hạn mức, thời hạn thẻ và tình trạng mượn sách."
        right={
          <Link href="/ban-doc/them" className={btnPrimaryCls}>
            <Plus className="size-4" />
            Cấp thẻ bạn đọc
          </Link>
        }
      >
        Bạn đọc
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Card>
        <SearchBar action="/ban-doc" q={q} placeholder="Tìm theo mã thẻ, họ tên hoặc lớp...">
          <select name="kind" defaultValue={kind} aria-label="Nhóm bạn đọc" className={`${inputCls} sm:w-48`}>
            <option value="">Tất cả nhóm bạn đọc</option>
            {Object.entries(kindLabel).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </SearchBar>
      </Card>

      {items.length ? (
        <Table head={["Bạn đọc", "Nhóm & lớp", "Hạn thẻ", "Đang mượn", "Trạng thái", "Thao tác"]}>
          {items.map((b) => (
            <tr key={b.id}>
              <td>
                <Link data-row href={`/ban-doc/${b.id}`} className="font-semibold text-orange-700 hover:underline">
                  {b.name}
                </Link>
                <div className="font-mono text-xs text-slate-500">{b.code}</div>
              </td>
              <td>
                <div>{kindLabel[b.kind] ?? b.kind}</div>
                {b.className && <div className="text-xs text-slate-500">{b.className}</div>}
              </td>
              <td>{dateShort(b.expiresOn)}</td>
              <td>{b.openLoans} phiếu</td>
              <td>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    b.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                  }`}
                >
                  {b.active ? "Hoạt động" : "Tạm khóa"}
                </span>
              </td>
              <td>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/ban-doc/${b.id}`} className={btnSecondaryCls}>
                    Chi tiết
                  </Link>
                  <Link href={`/ban-doc/${b.id}/sua`} className={btnSecondaryCls}>
                    Sửa thẻ
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Card>
          <Empty
            message="Chưa có thẻ bạn đọc phù hợp."
            action={
              <Link href="/ban-doc/them" className={btnPrimaryCls}>
                <Plus className="size-4" />
                Cấp thẻ bạn đọc
              </Link>
            }
          />
        </Card>
      )}

      <Pagination
        page={page}
        hasNext={data.length > 30}
        path="/ban-doc"
        params={{ q: q || undefined, kind: kind || undefined }}
      />
    </div>
  );
}
