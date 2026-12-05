import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { PageTitle } from "@/components/public/blocks";
import { CounselingComposer } from "@/components/feedback/counseling-composer";
import { COUNSELING } from "@/lib/guest";
import { formatDateTime } from "@/utils";

export const metadata = { title: "Thư tư vấn", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function GuestThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser({ allowGuest: true, next: `/khach/tu-van/${id}` });
  if (user.role !== "GUEST") redirect("/tu-van-tam-ly");
  // Chỉ chủ thư mới xem được; thư của người khác -> 404
  const f = await db.feedback.findFirst({ where: { id, userId: user.id, category: COUNSELING }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  if (!f) notFound();
  await db.feedback.update({ where: { id }, data: { guestSeenAt: new Date() } }); // mở xem = đã đọc phản hồi
  const items = [{ key: "root", mine: true, at: f.createdAt, content: f.content }, ...f.messages.map((m) => ({ key: m.id, mine: !m.fromStaff, at: m.createdAt, content: m.content }))];
  return (
    <div className="space-y-5">
      <PageTitle title="Thư tư vấn của bạn" description="Chỉ bạn và Ban chấp hành Đoàn trường xem được cuộc trao đổi này." />
      <Link href="/khach/tu-van" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="size-4" />Hộp thư</Link>
      <ol className="space-y-3">
        {items.map((m) => (
          <li key={m.key} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm shadow-xs ${m.mine ? "bg-primary text-white" : "border border-border bg-white text-slate-800"}`}>
              <div className="mb-0.5 text-[11px] opacity-70">{m.mine ? "Bạn" : "Ban chấp hành"} · {formatDateTime(m.at)}</div>
              <div className="whitespace-pre-wrap break-words">{m.content}</div>
            </div>
          </li>
        ))}
      </ol>
      {f.messages.every((m) => !m.fromStaff) && <p className="text-center text-sm text-muted">Thư của bạn đang chờ Ban chấp hành đọc và phản hồi.</p>}
      <div className="rounded-xl border border-border bg-white/85 p-4">
        <CounselingComposer mode="guest" threadId={id} placeholder="Nhắn thêm vào cuộc trao đổi này..." submitLabel="Gửi" />
      </div>
    </div>
  );
}
