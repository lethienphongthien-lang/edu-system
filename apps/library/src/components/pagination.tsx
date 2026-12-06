import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Params = Record<string, string | undefined>;

export function Pagination({
  page,
  hasNext,
  path,
  params = {},
  total,
  pageSize = 30,
}: {
  page: number;
  hasNext: boolean;
  path: string;
  params?: Params;
  total?: number;
  pageSize?: number;
}) {
  if (page === 1 && !hasNext) return null;

  const href = (targetPage: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: String(targetPage) })) {
      if (v) sp.set(k, v);
    }
    const qs = sp.toString();
    return qs ? `${path}?${qs}` : path;
  };

  const totalPages = total !== undefined ? Math.max(1, Math.ceil(total / pageSize)) : undefined;
  const from = (page - 1) * pageSize + 1;
  const to = total !== undefined ? Math.min(page * pageSize, total) : undefined;
  const btn =
    "inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-md border px-2.5 text-sm transition-colors";

  return (
    <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
      <p className="text-xs text-slate-500 sm:text-sm">
        {total !== undefined && to !== undefined ? (
          <>
            Hiển thị <b className="font-medium text-slate-700">{total === 0 ? 0 : from}–{to}</b> / {total}
          </>
        ) : (
          <>
            Trang <b className="font-medium text-slate-700">{page}</b>
          </>
        )}
      </p>
      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link href={href(page - 1)} className={`${btn} bg-white hover:bg-slate-50`} aria-label="Trang trước">
            <ChevronLeft className="size-4" />
            <span className="ml-1 hidden sm:inline">Trước</span>
          </Link>
        ) : (
          <span aria-disabled="true" className={`${btn} opacity-40`}>
            <ChevronLeft className="size-4" />
            <span className="ml-1 hidden sm:inline">Trước</span>
          </span>
        )}
        <span className="min-w-20 text-center text-sm font-medium tabular-nums">
          {totalPages ? `Trang ${page} / ${totalPages}` : `Trang ${page}`}
        </span>
        {hasNext ? (
          <Link href={href(page + 1)} className={`${btn} bg-white hover:bg-slate-50`} aria-label="Trang sau">
            <span className="mr-1 hidden sm:inline">Sau</span>
            <ChevronRight className="size-4" />
          </Link>
        ) : (
          <span aria-disabled="true" className={`${btn} opacity-40`}>
            <span className="mr-1 hidden sm:inline">Sau</span>
            <ChevronRight className="size-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
