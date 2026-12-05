import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { ictToday } from "@/lib/import-parse";
import { aiConfigured } from "@/lib/ai/gemini";
import { facebookConfigured } from "@/lib/services/facebook-import";
import { RichText } from "@/components/public/rich-text";
import { PageHeader } from "@/components/ui/misc";
import { ScheduledManager } from "@/components/cms/scheduled-manager";

export default async function ScheduledPostsPage() {
  await requireRole(["ADMIN"]);
  const items = await db.scheduledPost.findMany({ orderBy: [{ status: "asc" }, { scheduledFor: "asc" }], take: 200 });
  return (
    <>
      <PageHeader title="Đăng tự động" description="Tải lên hàng loạt tệp thông báo, kế hoạch, tin tức. Mỗi sáng 8h hệ thống tự đăng các bài đã tới ngày." />
      <ScheduledManager today={ictToday()} fbEnabled={facebookConfigured()} aiEnabled={aiConfigured()} items={items.map((i) => ({
        id: i.id, status: i.status, kind: i.kind, title: i.title, sourceName: i.sourceName, aiDrafted: i.aiDrafted, aiNote: i.aiNote, summary: i.summary, coverUrl: i.coverUrl, preview: <RichText text={i.content} />, sourceUrl: i.sourceUrl, error: i.error, articleId: i.articleId,
        date: new Date(i.scheduledFor.getTime() + 7 * 3600_000).toISOString().slice(0, 10),
      }))} />
    </>
  );
}
