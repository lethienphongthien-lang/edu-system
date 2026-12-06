import Link from "next/link";
import { Plus } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { COPY_STATES } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  inputCls,
  Notice,
  SearchBar,
  stateLabel,
  Table,
  Title,
} from "@/components/ui";

type SP = { q?: string; status?: string; titleId?: string; page?: string; ok?: string; error?: string };

type CopyRow = {
  id: string;
  bookTitleId: string;
  copyCode: string;
  title: string;
  status: string;
  condition: string | null;
  acquiredOn: Date | null;
  acquisitionSource: string | null;
  shelfLocation: string | null;
};

export default async function CopiesListPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireManager("/ban-sao");
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 100);
  const titleId = String(sp.titleId ?? "").trim().slice(0, 100);
  const status = COPY_STATES.some((s) => s === sp.status) ? sp.status! : "";
  const parsedPage = Number(sp.page);
  const page = Number.isInteger(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;

  const [data, focusTitle] = await Promise.all([
    rows<CopyRow>(
      `SELECT c.id, c."bookTitleId", c."copyCode", t.title, c.status, c.condition, c."acquiredOn", c."acquisitionSource", t."shelfLocation"
        FROM library."LibraryBookCopy" c JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
        WHERE ($3='' OR t.id=$3)
          AND ($4='' OR c.status::text=$4)
          AND ($1='' OR concat_ws(' ',c."copyCode",t.title,t."shelfLocation") ILIKE '%'||$1||'%')
        ORDER BY c."copyCode", c.id LIMIT 31 OFFSET $2`,
      [q, (page - 1) * 30, titleId, status],
    ),
    titleId
      ? rows<{ id: string; title: string }>('SELECT id, title FROM library."LibraryBookTitle" WHERE id=$1', [titleId])
      : Promise.resolve([]),
  ]);

  const items = data.slice(0, 30);

  return (
    <div className="space-y-4">
      <Title
        description={
          focusTitle[0]
            ? `Đang lọc bản sao của đầu sách: ${focusTitle[0].title}`
            : "Quản lý mã vạch, nguồn bổ sung và tình trạng từng bản sao trong kho."
        }
        right={
          <>
            {titleId && (
              <Link href="/ban-sao" className={btnSecondaryCls}>
                Xem toàn bộ kho
              </Link>
            )}
            <Link
              href={titleId ? `/ban-sao/nhap?titleId=${encodeURIComponent(titleId)}` : "/ban-sao/nhap"}
              className={btnPrimaryCls}
            >
              <Plus className="size-4" />
              Nhập bản sao
            </Link>
          </>
        }
      >
        Bản sao sách
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Card>
        <SearchBar action="/ban-sao" q={q} placeholder="Mã vạch, nhan đề hoặc vị trí kệ...">
          {titleId && <input type="hidden" name="titleId" value={titleId} />}
          <select name="status" defaultValue={status} aria-label="Trạng thái bản sao" className={`${inputCls} sm:w-44`}>
            <option value="">Tất cả trạng thái</option>
            {COPY_STATES.map((s) => (
              <option key={s} value={s}>
                {stateLabel[s]}
              </option>
            ))}
          </select>
        </SearchBar>
      </Card>

      {items.length ? (
        <Table head={["Mã vạch & đầu sách", "Vị trí kệ & nguồn nhập", "Trạng thái", "Tình trạng", "Thao tác"]}>
          {items.map((c) => (
            <tr key={c.id}>
              <td>
                <Link data-row href={`/ban-sao/${c.id}`} className="font-mono text-sm font-semibold text-orange-700 hover:underline">
                  {c.copyCode}
                </Link>
                <div className="mt-0.5 font-medium text-slate-900">{c.title}</div>
              </td>
              <td>
                <div>{c.shelfLocation ?? "—"}</div>
                <div className="text-xs text-slate-500">
                  {[c.acquisitionSource, c.acquiredOn ? dateShort(c.acquiredOn) : null].filter(Boolean).join(" · ") || "—"}
                </div>
              </td>
              <td>
                <Badge code={c.status} />
              </td>
              <td className="text-sm text-slate-600">{c.condition ?? "—"}</td>
              <td>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/ban-sao/${c.id}`} className={btnSecondaryCls}>
                    Chi tiết
                  </Link>
                  {c.status === "AVAILABLE" && (
                    <Link href={`/muon-tra?barcode=${encodeURIComponent(c.copyCode)}`} className={btnPrimaryCls}>
                      Cho mượn
                    </Link>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Card>
          <Empty
            message="Không có bản sao phù hợp."
            action={
              <Link
                href={titleId ? `/ban-sao/nhap?titleId=${encodeURIComponent(titleId)}` : "/ban-sao/nhap"}
                className={btnPrimaryCls}
              >
                <Plus className="size-4" />
                Nhập bản sao mới
              </Link>
            }
          />
        </Card>
      )}

      <Pagination
        page={page}
        hasNext={data.length > 30}
        path="/ban-sao"
        params={{
          q: q || undefined,
          status: status || undefined,
          titleId: titleId || undefined,
        }}
      />
    </div>
  );
}
