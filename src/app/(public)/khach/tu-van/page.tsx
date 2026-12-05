import Link from "next/link";
import { redirect } from "next/navigation";
import { HeartHandshake, Lock, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { PageTitle } from "@/components/public/blocks";
import { CounselingComposer } from "@/components/feedback/counseling-composer";
import { COUNSELING } from "@/lib/guest";
import { formatDateTime } from "@/utils";

export const metadata = { title: "Hộp thư tư vấn tâm lý", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function GuestInboxPage() {
  const user = await requireUser({ allowGuest: true, next: "/khach/tu-van" });
  if (user.role !== "GUEST") redirect("/tu-van-tam-ly");
  const threads = await db.feedback.findMany({ where: { userId: user.id, category: COUNSELING }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, content: true, createdAt: true, guestSeenAt: true, messages: { orderBy: { createdAt: "desc" }, take: 1, select: { fromStaff: true, createdAt: true } } } });
  return (
    <div className="space-y-6">
      <PageTitle title="Hộp thư tư vấn tâm lý" description="Gửi tâm sự riêng tư. Chỉ Ban chấp hành Đoàn trường đọc được; phản hồi sẽ hiện ngay trong hộp thư này." />
      <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/50 via-white to-indigo-50/40 p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-slate-800"><HeartHandshake className="size-5 text-primary" /><h2 className="font-bold">Viết thư mới</h2></div>
        <CounselingComposer mode="guest" goTo placeholder="Bạn đang nghĩ gì, điều gì làm bạn lo lắng? Cứ viết thoải mái, không ai phán xét." submitLabel="Gửi thư" />
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Lock className="size-3.5" />Nếu bạn đang gặp nguy hiểm hoặc cần giúp ngay, hãy gọi người thân hoặc số 111 (Tổng đài bảo vệ trẻ em) hay 115.</p>
      </div>
      <section>
        <h2 className="mb-2 font-semibold">Thư đã gửi</h2>
        {threads.length === 0 ? <p className="rounded-lg border border-border bg-white/85 p-4 text-sm text-muted">Bạn chưa gửi thư nào.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-white/85">
            {threads.map((t) => {
              const last = t.messages[0];
              const unread = !!last?.fromStaff && (!t.guestSeenAt || last.createdAt > t.guestSeenAt);
              return (
                <li key={t.id}>
                  <Link href={`/khach/tu-van/${t.id}`} className="flex items-start gap-3 p-3 hover:bg-primary-light/40">
                    <MessageCircle className="mt-0.5 size-4 shrink-0 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.content}</p>
                      <p className="text-xs text-muted">{formatDateTime(t.createdAt)}{last ? ` · tin mới nhất: ${last.fromStaff ? "Ban chấp hành" : "bạn"}` : " · đang chờ phản hồi"}</p>
                    </div>
                    {unread && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-white">Có phản hồi mới</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
