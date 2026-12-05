import { getT } from "@/lib/i18n/server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { formatDateTime } from "@/utils";
import { PageHeader } from "@/components/ui/misc";
import { FeedbackActions } from "@/components/feedback/feedback-actions";
import { CounselingComposer } from "@/components/feedback/counseling-composer";
import { HeartHandshake, Phone, Shield } from "lucide-react";

export async function generateMetadata() { return { title: (await getT())("cms.counsel.detail") }; }

export default async function CounselingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getT();
  await requireRole(["ADMIN"]);
  const { id } = await params;
  let f = await db.feedback.findUnique({ where: { id }, include: { user: { select: { fullName: true, username: true } }, messages: { orderBy: { createdAt: "asc" } } } });
  if (!f || f.category !== "TƯ VẤN TÂM LÝ") notFound();

  // Mở xem thì đánh dấu là đã đọc
  if (f.status === "NEW") {
    await db.feedback.update({ where: { id }, data: { status: "READ" } });
    f = { ...f, status: "READ" };
  }

  return (
    <>
      <PageHeader
        title={t("cms.counsel.title")}
        description={t("cms.counsel.sentAt", { time: formatDateTime(f.createdAt) })}
      />

      <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
          <Shield className="size-4 text-blue-600" />
          <span>{t("cms.counsel.senderInfo")}</span>
        </div>
        <p className="mt-1 text-sm font-medium text-slate-800">
          {f.user && <span className="mr-3 inline-flex items-center gap-1.5">Tài khoản khách: <b>{f.user.fullName}</b> <span className="text-slate-500">@{f.user.username}</span></span>}
          {f.contact ? (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <Phone className="size-3.5" />
              {f.contact}
            </span>
          ) : (
            <span className="italic text-slate-500">{t("cms.counsel.anonNote")}</span>
          )}
        </p>
      </div>

      <div className="mb-6 rounded-xl border border-border bg-white p-5 shadow-xs">
        <h3 className="mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {t("cms.counsel.msgHeading")}
        </h3>
        <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-800">
          {f.content}
        </div>
      </div>

      {f.user ? (
        <div className="mb-6 rounded-xl border border-border bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Trao đổi với khách</h3>
          <ol className="mb-4 space-y-2.5">
            {f.messages.length === 0 && <li className="text-sm text-slate-500">Chưa có phản hồi nào. Khách sẽ thấy câu trả lời của bạn trong hộp thư tư vấn của họ.</li>}
            {f.messages.map((m) => (
              <li key={m.id} className={`flex ${m.fromStaff ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-xl px-4 py-2 text-sm ${m.fromStaff ? "bg-primary text-white" : "border border-border bg-slate-50 text-slate-800"}`}>
                  <div className="mb-0.5 text-[11px] opacity-70">{m.fromStaff ? "Ban chấp hành" : "Khách"} · {formatDateTime(m.createdAt)}</div>
                  <div className="whitespace-pre-wrap break-words">{m.content}</div>
                </div>
              </li>
            ))}
          </ol>
          <CounselingComposer mode="staff" threadId={f.id} placeholder="Viết phản hồi cho khách (nhẹ nhàng, không phán xét)..." submitLabel="Gửi phản hồi" />
        </div>
      ) : (
        <p className="mb-6 rounded-lg border border-dashed border-border p-3 text-sm text-slate-500">Thư gửi ẩn danh (không có tài khoản) nên không có hộp thư để gửi phản hồi.</p>
      )}

      <FeedbackActions id={f.id} status={f.status} note={f.note ?? ""} />
    </>
  );
}

