import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookMarked,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Layers,
} from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  dateShort,
  Empty,
  fmtNumber,
  Notice,
  SearchBar,
  Table,
  Title,
} from "@/components/ui";

type Params = {
  tab?: string;
  q?: string;
  id?: string;
  add?: string;
  titleId?: string;
  state?: string;
  page?: string;
  ok?: string;
  error?: string;
};

const ACTION_NAME: Record<string, string> = {
  CHECKOUT: "Cho mượn",
  CHECKIN: "Nhận trả",
  LOST: "Báo mất",
  RENEW: "Gia hạn",
  ACCESSION: "Nhập kho",
  CATALOG_ADD: "Thêm đầu sách",
  CATALOG_EDIT: "Sửa đầu sách",
  CATALOG_DELETE: "Xóa đầu sách",
  BORROWER_ADD: "Cấp thẻ",
  BORROWER_LINK: "Liên kết Danh bạ",
  BORROWER_EDIT: "Cập nhật thẻ",
  HOLD: "Đặt trước",
  CANCEL_HOLD: "Hủy đặt trước",
  POLICY: "Cập nhật quy chế",
  ACCOUNT_ADD: "Tạo tài khoản",
  ACCOUNT_TOGGLE: "Đổi trạng thái tài khoản",
  COPY_STATE: "Đổi trạng thái sách",
  INVENTORY_OPEN: "Mở kiểm kê",
  INVENTORY_CLOSE: "Đóng kiểm kê",
};

function legacyRedirect(sp: Params): string | null {
  if (!sp.tab) return null;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const id = typeof sp.id === "string" ? sp.id.trim().slice(0, 100) : "";
  const titleId = typeof sp.titleId === "string" ? sp.titleId.trim().slice(0, 100) : "";
  const state = ["open", "overdue", "closed"].includes(sp.state ?? "") ? sp.state! : "";
  const build = (path: string, extra: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
  switch (sp.tab) {
    case "overview":
      return "/";
    case "catalog":
      return sp.add === "1" ? "/dau-sach/them" : build("/dau-sach", { q });
    case "copies":
      return build("/ban-sao", { q, titleId });
    case "circulation":
      return "/muon-tra";
    case "loans":
    case "my-loans":
      return build("/phieu-muon", { q, state });
    case "borrowers":
      return build("/ban-doc", { q });
    case "holds":
      return build("/dat-truoc", { q });
    case "inventory":
      return id ? `/kiem-ke/${encodeURIComponent(id)}` : "/kiem-ke";
    case "reports":
      return "/bao-cao";
    case "settings":
      return "/quy-che";
    default:
      return null;
  }
}

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const target = legacyRedirect(sp);
  if (target) redirect(target);

  const viewer = await requireViewer("/");
  const manage = canManage(viewer);

  if (!manage) {
    const [[summary], activeLoans, activeHolds] = await Promise.all([
      rows<{ open: number; overdue: number; holds: number }>(
        `SELECT
          (SELECT count(*)::int FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
            WHERE (b."studentId"=$1 OR b.id=$2) AND l.status IN ${OPEN_LOANS}) AS open,
          (SELECT count(*)::int FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
            WHERE (b."studentId"=$1 OR b.id=$2) AND l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC') AS overdue,
          (SELECT count(*)::int FROM library."Hold" h JOIN library."BorrowerView" b ON b.id=h."borrowerId"
            WHERE (b."studentId"=$1 OR b.id=$2) AND h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now())) AS holds`,
        [viewer.studentId, viewer.borrowerId],
      ),
      rows<{ id: string; loanCode: string | null; dueDate: Date; overdue: boolean }>(
        `SELECT l.id, l."loanCode", l."dueDate", l."dueDate"<now() AT TIME ZONE 'UTC' AS overdue
          FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
          WHERE (b."studentId"=$1 OR b.id=$2) AND l.status IN ${OPEN_LOANS}
          ORDER BY l."dueDate" LIMIT 6`,
        [viewer.studentId, viewer.borrowerId],
      ),
      rows<{ id: string; titleId: string; title: string; expiresAt: Date | null }>(
        `SELECT h.id, t.id AS "titleId", t.title, h."expiresAt"
          FROM library."Hold" h JOIN library."LibraryBookTitle" t ON t.id=h."bookTitleId"
          JOIN library."BorrowerView" b ON b.id=h."borrowerId"
          WHERE (b."studentId"=$1 OR b.id=$2) AND h.status='WAITING' AND (h."expiresAt" IS NULL OR h."expiresAt">now())
          ORDER BY h."createdAt" LIMIT 6`,
        [viewer.studentId, viewer.borrowerId],
      ),
    ]);

    return (
      <div className="space-y-4">
        <Title
          description="Tra cứu kho sách, theo dõi phiếu mượn và lượt đặt trước của bạn."
          right={
            <Link href="/dau-sach" className={btnPrimaryCls}>
              <BookOpen className="size-4" />
              Tra cứu đầu sách
            </Link>
          }
        >
          Xin chào, {viewer.name}
        </Title>

        <Notice ok={sp.ok} error={sp.error} />

        <Card>
          <SearchBar action="/dau-sach" q="" placeholder="Tìm nhanh sách theo nhan đề, tác giả, ISBN hoặc mã vạch..." />
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link href="/phieu-muon?state=open" className="block">
            <Card className="flex items-center gap-3 transition-colors hover:border-orange-500">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
                <ClipboardList className="size-5" />
              </span>
              <div>
                <div className="text-xs text-slate-500">Phiếu đang mượn</div>
                <div className="text-xl font-bold tabular-nums">{fmtNumber(summary.open)}</div>
              </div>
            </Card>
          </Link>
          <Link href="/phieu-muon?state=overdue" className="block">
            <Card className="flex items-center gap-3 transition-colors hover:border-orange-500">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-red-100 text-red-700">
                <CalendarClock className="size-5" />
              </span>
              <div>
                <div className="text-xs text-slate-500">Phiếu quá hạn</div>
                <div className="text-xl font-bold tabular-nums">{fmtNumber(summary.overdue)}</div>
              </div>
            </Card>
          </Link>
          <Link href="/dat-truoc" className="block">
            <Card className="flex items-center gap-3 transition-colors hover:border-orange-500">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-700">
                <BookMarked className="size-5" />
              </span>
              <div>
                <div className="text-xs text-slate-500">Đặt trước đang chờ</div>
                <div className="text-xl font-bold tabular-nums">{fmtNumber(summary.holds)}</div>
              </div>
            </Card>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card
            title="Sách tôi đang mượn"
            action={
              <Link href="/phieu-muon" className="text-xs font-medium text-orange-700 hover:underline">
                Xem tất cả
              </Link>
            }
          >
            {activeLoans.length ? (
              <Table bare head={["Số phiếu", "Hạn trả", "Trạng thái"]}>
                {activeLoans.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link data-row href={`/phieu-muon/${l.id}`} className="font-mono text-sm font-semibold text-orange-700 hover:underline">
                        {l.loanCode ?? "Phiếu cũ"}
                      </Link>
                    </td>
                    <td>{dateShort(l.dueDate)}</td>
                    <td>
                      <Badge code={l.overdue ? "OVERDUE" : "BORROWED"} />
                    </td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty message="Bạn chưa có phiếu mượn nào đang mở." />
            )}
          </Card>

          <Card
            title="Sách tôi đặt trước"
            action={
              <Link href="/dat-truoc" className="text-xs font-medium text-orange-700 hover:underline">
                Xem hàng chờ
              </Link>
            }
          >
            {activeHolds.length ? (
              <Table bare head={["Đầu sách", "Hạn giữ lượt"]}>
                {activeHolds.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <Link data-row href={`/dau-sach/${h.titleId}`} className="font-medium text-orange-700 hover:underline">
                        {h.title}
                      </Link>
                    </td>
                    <td>{dateShort(h.expiresAt)}</td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty message="Chưa có lượt đặt trước nào." />
            )}
          </Card>
        </div>
      </div>
    );
  }

  const [[count], recent, due] = await Promise.all([
    rows<{ titles: number; copies: number; open: number; overdue: number }>(
      `SELECT
        (SELECT count(*)::int FROM library."LibraryBookTitle") titles,
        (SELECT count(*)::int FROM library."LibraryBookCopy" WHERE status <> 'WITHDRAWN') copies,
        (SELECT count(*)::int FROM library."LibraryLoan" WHERE status IN ${OPEN_LOANS}) open,
        (SELECT count(*)::int FROM library."LibraryLoan" WHERE status IN ${OPEN_LOANS} AND "dueDate"<now() AT TIME ZONE 'UTC') overdue`,
    ),
    rows<{ id: number; action: string; detail: string | null; createdAt: Date }>(
      `SELECT id, action, detail, "createdAt" FROM library."Activity" ORDER BY id DESC LIMIT 8`,
    ),
    rows<{ id: string; loanCode: string | null; name: string; className: string | null; dueDate: Date; overdue: boolean }>(
      `SELECT l.id, l."loanCode", b.name, b."className", l."dueDate", l."dueDate"<now() AT TIME ZONE 'UTC' AS overdue
        FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
        WHERE l.status IN ${OPEN_LOANS} ORDER BY l."dueDate" LIMIT 8`,
    ),
  ]);

  const todayText = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "long",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

  return (
    <div className="space-y-4">
      <Title
        description={`Theo dõi tình trạng kho sách và lưu thông · ${todayText}`}
        right={
          <>
            <Link href="/muon-tra" className={btnPrimaryCls}>
              <ArrowUpFromLine className="size-4" />
              Cho mượn sách
            </Link>
            <Link href="/muon-tra?mode=checkin" className={btnSecondaryCls}>
              <ArrowDownToLine className="size-4" />
              Nhận trả sách
            </Link>
          </>
        }
      >
        Tổng quan thư viện
      </Title>

      <Notice ok={sp.ok} error={sp.error} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Link href="/dau-sach" className="block">
          <Card className="flex items-center gap-3 p-3 transition-colors hover:border-orange-500 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
              <BookOpen className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-slate-500">Đầu sách</div>
              <div className="truncate text-xl font-bold tabular-nums">{fmtNumber(count.titles)}</div>
            </div>
          </Card>
        </Link>
        <Link href="/ban-sao" className="block">
          <Card className="flex items-center gap-3 p-3 transition-colors hover:border-orange-500 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-100 text-blue-700">
              <Layers className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-slate-500">Bản sao trong kho</div>
              <div className="truncate text-xl font-bold tabular-nums">{fmtNumber(count.copies)}</div>
            </div>
          </Card>
        </Link>
        <Link href="/phieu-muon?state=open" className="block">
          <Card className="flex items-center gap-3 p-3 transition-colors hover:border-orange-500 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-green-100 text-green-700">
              <ClipboardList className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-slate-500">Phiếu đang mở</div>
              <div className="truncate text-xl font-bold tabular-nums">{fmtNumber(count.open)}</div>
            </div>
          </Card>
        </Link>
        <Link href="/phieu-muon?state=overdue" className="block">
          <Card className="flex items-center gap-3 p-3 transition-colors hover:border-orange-500 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700">
              <CalendarClock className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-slate-500">Phiếu quá hạn</div>
              <div className="truncate text-xl font-bold tabular-nums">{fmtNumber(count.overdue)}</div>
            </div>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card
          title="Sắp đến hạn và quá hạn"
          action={
            <Link href="/bao-cao" className="text-xs font-medium text-orange-700 hover:underline">
              Xem báo cáo
            </Link>
          }
        >
          {due.length ? (
            <Table bare head={["Phiếu mượn", "Bạn đọc", "Hạn trả"]}>
              {due.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link
                      data-row
                      href={`/phieu-muon/${item.id}`}
                      className="font-mono text-sm font-semibold text-orange-700 hover:underline"
                    >
                      {item.loanCode ?? "Phiếu cũ"}
                    </Link>
                  </td>
                  <td>
                    <div className="font-medium">{item.name}</div>
                    {item.className && <div className="text-xs text-slate-500">{item.className}</div>}
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{dateShort(item.dueDate)}</span>
                      {item.overdue && <Badge code="OVERDUE" />}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty message="Chưa có phiếu mượn đang mở." />
          )}
        </Card>

        <Card title="Nhật ký gần đây">
          {recent.length ? (
            <ul className="divide-y text-sm">
              {recent.map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <span className="font-medium">{ACTION_NAME[event.action] ?? event.action}</span>
                    {event.detail && <span className="ml-2 text-xs text-slate-500">{event.detail}</span>}
                  </div>
                  <time className="shrink-0 text-xs text-slate-400">{dateShort(event.createdAt)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <Empty message="Hoạt động mượn trả và quản lý kho sẽ hiện ở đây." />
          )}
        </Card>
      </div>
    </div>
  );
}
