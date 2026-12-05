import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { cleanContent } from "@/lib/sanitize";
import { notifyUsers } from "@/lib/notify";

const AI_USERNAME = "tro-ly-ai";

/**
 * Tài khoản tác giả cho bài đăng tự động: "Trợ lý AI". Vai trò EXTERNAL + bị khóa + mật khẩu không hợp lệ
 * nên không đăng nhập được, không vào Cổng thông tin và không nhận thông báo. Tự tạo ở lần đăng đầu tiên.
 */
export async function getAiAuthorId(): Promise<string> {
  const u = await db.user.upsert({
    where: { username: AI_USERNAME },
    update: {},
    create: { username: AI_USERNAME, fullName: "Trợ lý AI", role: "EXTERNAL", status: "LOCKED", passwordHash: "!disabled", mustChangePassword: false },
    select: { id: true },
  });
  return u.id;
}

export type PublishResult = { published: number; failed: number; articleSlugs: string[] };

/**
 * Đăng mọi bài trong hàng đợi đã tới ngày (scheduledFor <= now). Cron 8h sáng gọi hàm này;
 * bỏ lỡ ngày nào thì lần chạy sau đăng bù. Mỗi bài được "giành" bằng updateMany có điều kiện
 * status=PENDING nên hai lần chạy chồng nhau không đăng trùng.
 */
export async function publishDuePosts(now = new Date(), onlyId?: string): Promise<PublishResult> {
  const due = await db.scheduledPost.findMany({
    where: { status: "PENDING", ...(onlyId ? { id: onlyId } : { scheduledFor: { lte: now } }) },
    orderBy: { scheduledFor: "asc" },
    take: 100,
  });
  const res: PublishResult = { published: 0, failed: 0, articleSlugs: [] };
  const authorId = due.length ? await getAiAuthorId() : null;
  for (const p of due) {
    try {
      const content = cleanContent(p.content);
      const slug = uniqueSlug(p.title);
      const done = await db.$transaction(async (tx) => {
        const claimed = await tx.scheduledPost.updateMany({ where: { id: p.id, status: "PENDING" }, data: { status: "PUBLISHED", publishedAt: now, error: null } });
        if (!claimed.count) return false;
        const a = await tx.article.create({
          data: { kind: p.kind, title: p.title, slug, summary: p.summary, content, coverUrl: p.coverUrl, coverPublicId: p.coverPublicId, published: true, publishedAt: now, authorId },
        });
        await tx.scheduledPost.update({ where: { id: p.id }, data: { articleId: a.id } });
        return true;
      });
      if (!done) continue;
      res.published++;
      res.articleSlugs.push(slug);
      if (p.kind === "ANNOUNCEMENT") {
        const users = await db.user.findMany({ where: { status: "ACTIVE", role: { not: "EXTERNAL" } }, select: { id: true } });
        await notifyUsers(users.map((u) => u.id), { type: "SYSTEM", title: "Thông báo mới từ Đoàn trường", body: p.title, link: `/bai-viet/${slug}` });
      }
    } catch (e) {
      res.failed++;
      await db.scheduledPost.update({ where: { id: p.id }, data: { status: "FAILED", error: (e instanceof Error ? e.message : String(e)).slice(0, 300) } });
    }
  }
  return res;
}
