import Link from "next/link";
import { notFound } from "next/navigation";
import { BookMarked, Layers, Pencil, Plus } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { rows } from "@/lib/db";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  Hidden,
  Notice,
  Op,
  Table,
  Title,
} from "@/components/ui";

type TitleDetail = {
  id: string;
  code: string | null;
  title: string;
  author: string | null;
  publisher: string | null;
  publishYear: number | null;
  category: string | null;
  classification: string | null;
  shelfLocation: string | null;
  language: string | null;
  isbn: string | null;
  description: string | null;
};

type CopyRow = {
  id: string;
  copyCode: string;
  status: string;
  condition: string | null;
  acquisitionSource: string | null;
  acquiredOn: Date | null;
};

type HoldRow = {
  id: string;
  name: string;
  code: string;
  createdAt: Date;
  expiresAt: Date | null;
  position: number;
};

export default async function TitleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const viewer = await requireViewer(`/dau-sach/${id}`);
  const manage = canManage(viewer);

  const [item] = await rows<TitleDetail>(
    `SELECT id,code,title,author,publisher,"publishYear",category,classification,"shelfLocation",language,isbn,description
      FROM library."LibraryBookTitle" WHERE id=$1`,
    [id],
  );
  if (!item) notFound();

  const [copies, holds] = await Promise.all([
    rows<CopyRow>(
      `SELECT id,"copyCode",status,condition,"acquisitionSource","acquiredOn"
        FROM library."LibraryBookCopy" WHERE "bookTitleId"=$1 ORDER BY "copyCode", id`,
      [id],
    ),
    manage
      ? rows<HoldRow>(
          `SELECT h.id, b.name, b.code, h."createdAt", h."expiresAt",
              row_number() OVER(ORDER BY h."createdAt", h.id)::int AS position
            FROM library."Hold" h JOIN library."BorrowerView" b ON b.id=h."borrowerId"
            WHERE h."bookTitleId"=$1 AND h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now())
            ORDER BY h."createdAt", h.id`,
          [id],
        )
      : Promise.resolve([]),
  ]);

  const activeCopies = copies.filter((c) => c.status !== "WITHDRAWN");
  const availableCount = copies.filter((c) => c.status === "AVAILABLE").length;
  const borrowedCount = copies.filter((c) => c.status === "BORROWED").length;

  return (
    <div className="space-y-4">
      <Title
        description={[item.author, item.publisher, item.publishYear].filter(Boolean).join(" · ") || "Thông tin chi tiết đầu sách"}
        right={
          manage ? (
            <>
              <Link href={`/ban-sao/nhap?titleId=${encodeURIComponent(item.id)}`} className={btnPrimaryCls}>
                <Plus className="size-4" />
                Nhập bản sao
              </Link>
              <Link href={`/dau-sach/${item.id}/sua`} className={btnSecondaryCls}>
                <Pencil className="size-4" />
                Sửa biên mục
              </Link>
            </>
          ) : (
            <Op op="hold" returnTo={`/dau-sach/${item.id}`} errorTo={`/dau-sach/${item.id}`}>
              <Hidden name="titleId" value={item.id} />
              <button type="submit" className={btnPrimaryCls}>
                <BookMarked className="size-4" />
                Đặt trước sách này
              </button>
            </Op>
          )
        }
      >
        {item.title}
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <div className="text-xs text-slate-500">Tổng bản sao đang phục vụ</div>
          <div className="mt-1 text-2xl font-bold tabular-nums">{activeCopies.length}</div>
        </Card>
        <Card>
          <div className="text-xs text-slate-500">Sẵn sàng trên kệ</div>
          <div className="mt-1 text-2xl font-bold text-green-700 tabular-nums">{availableCount}</div>
        </Card>
        <Card>
          <div className="text-xs text-slate-500">Đang được mượn</div>
          <div className="mt-1 text-2xl font-bold text-blue-700 tabular-nums">{borrowedCount}</div>
        </Card>
      </div>

      <Card title="Thông tin biên mục">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Mã đầu sách</dt>
            <dd className="mt-0.5 font-mono font-medium">{item.code ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">ISBN</dt>
            <dd className="mt-0.5 font-mono font-medium">{item.isbn ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Thể loại</dt>
            <dd className="mt-0.5 font-medium">{item.category ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Ký hiệu phân loại / DDC</dt>
            <dd className="mt-0.5 font-medium">{item.classification ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Vị trí kệ</dt>
            <dd className="mt-0.5 font-medium">{item.shelfLocation ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Ngôn ngữ</dt>
            <dd className="mt-0.5 font-medium">{item.language ?? "—"}</dd>
          </div>
        </dl>
        {item.description && (
          <div className="mt-4 border-t pt-3 text-sm text-slate-700">
            <div className="mb-1 text-xs font-medium text-slate-500">Ghi chú biên mục</div>
            <p className="whitespace-pre-line">{item.description}</p>
          </div>
        )}
      </Card>

      <Card
        title={`Danh sách bản sao (${copies.length})`}
        action={
          manage && (
            <Link href={`/ban-sao?titleId=${encodeURIComponent(item.id)}`} className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:underline">
              <Layers className="size-3.5" />
              Mở ở trang Bản sao
            </Link>
          )
        }
      >
        {copies.length ? (
          <Table bare head={["Mã vạch", "Trạng thái", "Tình trạng", "Nguồn & ngày nhập", ...(manage ? ["Thao tác"] : [])]}>
            {copies.map((c) => (
              <tr key={c.id}>
                <td>
                  {manage ? (
                    <Link data-row href={`/ban-sao/${c.id}`} className="font-mono text-xs font-semibold text-orange-700 hover:underline">
                      {c.copyCode}
                    </Link>
                  ) : (
                    <code className="font-mono text-xs font-semibold">{c.copyCode}</code>
                  )}
                </td>
                <td>
                  <Badge code={c.status} />
                </td>
                <td>{c.condition ?? "—"}</td>
                <td className="text-xs text-slate-600">
                  {[c.acquisitionSource, c.acquiredOn ? dateShort(c.acquiredOn) : null].filter(Boolean).join(" · ") || "—"}
                </td>
                {manage && (
                  <td>
                    <Link href={`/ban-sao/${c.id}`} className={btnSecondaryCls}>
                      Chi tiết
                    </Link>
                  </td>
                )}
              </tr>
            ))}
          </Table>
        ) : (
          <Empty
            message="Đầu sách này chưa có bản sao trong kho."
            action={
              manage && (
                <Link href={`/ban-sao/nhap?titleId=${encodeURIComponent(item.id)}`} className={btnPrimaryCls}>
                  <Plus className="size-4" />
                  Nhập bản sao đầu tiên
                </Link>
              )
            }
          />
        )}
      </Card>

      {manage && (
        <Card
          title={`Hàng chờ đặt trước (${holds.length})`}
          action={
            <Link href={"/dat-truoc/them?titleId=" + encodeURIComponent(item.id)} className="text-xs font-medium text-orange-700 hover:underline">
              Đặt trước cho bạn đọc
            </Link>
          }
        >
          {holds.length ? (
            <Table bare head={["Thứ tự", "Bạn đọc", "Ngày đặt", "Hạn giữ lượt"]}>
              {holds.map((h) => (
                <tr key={h.id}>
                  <td className="font-semibold">#{h.position}</td>
                  <td>
                    <div className="font-medium">{h.name}</div>
                    <div className="font-mono text-xs text-slate-500">{h.code}</div>
                  </td>
                  <td>{dateShort(h.createdAt)}</td>
                  <td>{dateShort(h.expiresAt)}</td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty message="Hiện không có bạn đọc nào đang đặt trước đầu sách này." />
          )}
        </Card>
      )}
    </div>
  );
}
