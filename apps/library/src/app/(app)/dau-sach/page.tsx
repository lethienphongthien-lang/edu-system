import Link from "next/link";
import { BookOpen, LayoutGrid, Plus, Table as TableIcon } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { catalog } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Pagination } from "@/components/pagination";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  Empty,
  Hidden,
  inputCls,
  Notice,
  Op,
  SearchBar,
  Table,
  Title,
} from "@/components/ui";

type SP = { q?: string; category?: string; avail?: string; page?: string; v?: string; ok?: string; error?: string };

export default async function CatalogListPage({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await requireViewer("/dau-sach");
  const manage = canManage(viewer);
  const sp = await searchParams;

  const q = String(sp.q ?? "").trim().slice(0, 100);
  const category = String(sp.category ?? "").trim().slice(0, 100);
  const onlyAvailable = sp.avail === "1";
  const view = sp.v === "cards" ? "cards" : "table";
  const parsedPage = Number(sp.page);
  const page = Number.isInteger(parsedPage) ? Math.min(Math.max(parsedPage, 1), 10000) : 1;

  const [data, categories] = await Promise.all([
    catalog(q, page, { category, onlyAvailable }),
    rows<{ category: string }>(
      `SELECT DISTINCT category FROM library."LibraryBookTitle" WHERE category IS NOT NULL AND category <> '' ORDER BY category`,
    ),
  ]);

  const items = data.slice(0, 30);
  const buildViewHref = (nextView: "table" | "cards") => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (onlyAvailable) params.set("avail", "1");
    if (nextView === "cards") params.set("v", "cards");
    const s = params.toString();
    return s ? `/dau-sach?${s}` : "/dau-sach";
  };

  return (
    <div className="space-y-4">
      <Title
        description="Tra cứu nhan đề, tác giả, ISBN, phân loại và vị trí kệ trong thư viện."
        right={
          manage && (
            <Link href="/dau-sach/them" className={btnPrimaryCls}>
              <Plus className="size-4" />
              Thêm đầu sách
            </Link>
          )
        }
      >
        Đầu sách
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <SearchBar action="/dau-sach" q={q} placeholder="Nhan đề, tác giả, ISBN, mã sách hoặc mã vạch bản sao...">
              <input type="hidden" name="v" value={view} />
              <select name="category" defaultValue={category} aria-label="Thể loại" className={`${inputCls} sm:w-44`}>
                <option value="">Tất cả thể loại</option>
                {categories.map((c) => (
                  <option key={c.category} value={c.category}>
                    {c.category}
                  </option>
                ))}
              </select>
              <label className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-white px-3 text-xs font-medium text-slate-700">
                <input type="checkbox" name="avail" value="1" defaultChecked={onlyAvailable} />
                Còn sách trên kệ
              </label>
            </SearchBar>
          </div>

          <div className="inline-flex rounded-md border bg-white p-0.5">
            <Link
              href={buildViewHref("table")}
              className={`inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-medium ${
                view === "table" ? "bg-orange-100 text-orange-800" : "text-slate-600 hover:bg-slate-50"
              }`}
              title="Dạng bảng"
            >
              <TableIcon className="size-3.5" />
              Bảng
            </Link>
            <Link
              href={buildViewHref("cards")}
              className={`inline-flex h-8 items-center gap-1 rounded px-2.5 text-xs font-medium ${
                view === "cards" ? "bg-orange-100 text-orange-800" : "text-slate-600 hover:bg-slate-50"
              }`}
              title="Dạng thẻ"
            >
              <LayoutGrid className="size-3.5" />
              Thẻ
            </Link>
          </div>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card>
          <Empty
            message="Không tìm thấy đầu sách phù hợp."
            action={
              manage && (
                <Link href="/dau-sach/them" className={btnPrimaryCls}>
                  <Plus className="size-4" />
                  Thêm đầu sách đầu tiên
                </Link>
              )
            }
          />
        </Card>
      ) : view === "cards" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {items.map((item) => (
            <Card key={item.id} className="flex h-full flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
                  <BookOpen className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.code && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        {item.code}
                      </span>
                    )}
                    {item.category && (
                      <span className="rounded bg-orange-50 px-1.5 py-0.5 text-xs text-orange-700">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/dau-sach/${item.id}`}
                    className="mt-1 block text-base font-semibold text-slate-900 hover:text-orange-700 hover:underline"
                  >
                    {item.title}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {[item.author, item.publisher, item.publishYear].filter(Boolean).join(" · ") || "Chưa rõ tác giả"}
                  </div>
                  {item.shelfLocation && (
                    <div className="mt-1 text-xs text-slate-600">Kệ: {item.shelfLocation}</div>
                  )}
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3 text-xs">
                <span>
                  Sẵn sàng:{" "}
                  <b className={item.available > 0 ? "text-green-700" : "text-red-600"}>
                    {item.available} / {item.total}
                  </b>{" "}
                  cuốn
                </span>
                <div className="flex items-center gap-1.5">
                  <Link href={`/dau-sach/${item.id}`} className={btnSecondaryCls}>
                    Chi tiết
                  </Link>
                  {!manage && (
                    <Op op="hold" returnTo="/dat-truoc" errorTo="/dau-sach">
                      <Hidden name="titleId" value={item.id} />
                      <button type="submit" className={btnPrimaryCls}>
                        Đặt trước
                      </button>
                    </Op>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Table head={["Nhan đề", "Phân loại & vị trí", "Bản sao", "Thao tác"]}>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <Link data-row href={`/dau-sach/${item.id}`} className="font-semibold text-orange-700 hover:underline">
                  {item.title}
                </Link>
                <div className="text-xs text-slate-500">
                  {[item.author, item.publisher, item.publishYear].filter(Boolean).join(" · ") || "—"}
                </div>
                {(item.code || item.isbn) && (
                  <div className="mt-0.5 font-mono text-xs text-slate-500">
                    {[item.code, item.isbn ? `ISBN ${item.isbn}` : null].filter(Boolean).join(" · ")}
                  </div>
                )}
              </td>
              <td>
                <div>{item.category ?? "—"}</div>
                <div className="text-xs text-slate-500">
                  {[item.classification, item.shelfLocation, item.language].filter(Boolean).join(" · ")}
                </div>
              </td>
              <td>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    item.available > 0 ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {item.available} / {item.total} sẵn sàng
                </span>
              </td>
              <td>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/dau-sach/${item.id}`} className={btnSecondaryCls}>
                    Chi tiết
                  </Link>
                  {manage ? (
                    <Link href={`/dau-sach/${item.id}/sua`} className={btnSecondaryCls}>
                      Sửa
                    </Link>
                  ) : (
                    <Op op="hold" returnTo="/dat-truoc" errorTo="/dau-sach">
                      <Hidden name="titleId" value={item.id} />
                      <button type="submit" className={btnPrimaryCls}>
                        Đặt trước
                      </button>
                    </Op>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Pagination
        page={page}
        hasNext={data.length > 30}
        path="/dau-sach"
        params={{
          q: q || undefined,
          category: category || undefined,
          avail: onlyAvailable ? "1" : undefined,
          v: view === "cards" ? "cards" : undefined,
        }}
      />
    </div>
  );
}
