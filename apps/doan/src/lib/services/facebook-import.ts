import { db } from "@/lib/db";
import { textToHtml } from "@/lib/import-parse";
import { aiConfigured } from "@/lib/ai/gemini";
import { aiRewriteFacebook, type AiPost } from "@/lib/services/ai-posts";
import { isCloudinaryConfigured, uploadImage } from "@/lib/cloudinary";

const base = () => (process.env.FB_GRAPH_BASE || "https://graph.facebook.com/v21.0").replace(/\/$/, "");
export const facebookConfigured = () => !!(process.env.FB_PAGE_ID && process.env.FB_PAGE_TOKEN);

type FbPost = { id: string; message?: string; full_picture?: string; permalink_url?: string; created_time?: string };
export type FbImportResult = { fetched: number; added: number; skipped: number; error?: string };

const firstLine = (m: string) => {
  const l = m.split("\n").map((x) => x.trim()).find(Boolean) ?? "";
  return (l.length > 100 ? `${l.slice(0, 97)}...` : l).replace(/\s+/g, " ");
};

async function fetchCover(url: string) {
  if (!isCloudinaryConfigured()) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!r.ok || !(r.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024) return null;
    const up = await uploadImage(buf, "activities"); // link ảnh Facebook hết hạn nên phải lưu lại
    return { url: up.secure_url, publicId: up.public_id };
  } catch {
    return null;
  }
}

/**
 * Lấy bài mới của Trang Facebook về hàng đợi ở trạng thái REVIEW (Admin duyệt rồi mới đăng).
 * Chỉ lấy bài mới hơn bài đã nhập gần nhất (mặc định 14 ngày đầu); fbPostId unique chặn nhập trùng.
 * Không bao giờ ghi token vào log hay thông báo lỗi.
 */
export async function importFacebookPosts(now = new Date()): Promise<FbImportResult> {
  const res: FbImportResult = { fetched: 0, added: 0, skipped: 0 };
  if (!facebookConfigured()) return { ...res, error: "Chưa cấu hình FB_PAGE_ID / FB_PAGE_TOKEN" };
  const last = await db.scheduledPost.findFirst({ where: { fbPostId: { not: null } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  const since = Math.floor(((last ? last.createdAt.getTime() - 86400_000 : now.getTime() - 14 * 86400_000)) / 1000);
  const url = new URL(`${base()}/${encodeURIComponent(process.env.FB_PAGE_ID!)}/published_posts`);
  url.searchParams.set("fields", "id,message,full_picture,permalink_url,created_time");
  url.searchParams.set("since", String(since));
  url.searchParams.set("limit", "25");
  url.searchParams.set("access_token", process.env.FB_PAGE_TOKEN!);
  let posts: FbPost[];
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000), cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { data?: FbPost[]; error?: { message?: string; code?: number } };
    if (!r.ok || !j.data) {
      const code = j.error?.code;
      return { ...res, error: code === 190 ? "Token Facebook hết hạn hoặc bị thu hồi, hãy tạo lại FB_PAGE_TOKEN" : `Facebook từ chối (HTTP ${r.status}${code ? `, mã ${code}` : ""})` };
    }
    posts = j.data;
  } catch {
    return { ...res, error: "Không kết nối được Facebook" };
  }
  res.fetched = posts.length;
  let aiLeft = aiConfigured() && process.env.FB_AI_REWRITE !== "off" ? 10 : 0; // tối đa 10 bài viết lại mỗi lần chạy
  for (const p of posts) {
    const msg = (p.message ?? "").trim();
    if (!msg) { res.skipped++; continue; } // bài chỉ có ảnh/video, không có chữ
    if (await db.scheduledPost.findUnique({ where: { fbPostId: p.id }, select: { id: true } })) { res.skipped++; continue; }
    const cover = p.full_picture ? await fetchCover(p.full_picture) : null;
    const link = p.permalink_url && /^https:\/\/([a-z0-9-]+\.)?facebook\.com\//i.test(p.permalink_url) ? p.permalink_url : null;
    let ai: AiPost | null = null;
    if (aiLeft > 0) { aiLeft--; try { ai = await aiRewriteFacebook(msg); } catch { ai = null; } } // AI lỗi hoặc thêm số liệu lạ: dùng nguyên văn
    const content = (ai?.contentHtml ?? textToHtml(msg)) + (link ? `<p><a href="${link}">Xem bài gốc trên Facebook</a></p>` : "");
    const at = p.created_time ? new Date(p.created_time) : now;
    const ict = new Date(now.getTime() + 7 * 3600_000);
    try {
      await db.scheduledPost.create({
        data: { status: "REVIEW", kind: "NEWS", title: ai?.title ?? firstLine(msg), summary: ai?.summary ?? null, aiDrafted: !!ai, aiNote: ai?.note ?? null, content, scheduledFor: new Date(Date.UTC(ict.getUTCFullYear(), ict.getUTCMonth(), ict.getUTCDate()) - 7 * 3600_000),
          sourceName: "Facebook", sourceUrl: link, fbPostId: p.id, coverUrl: cover?.url ?? null, coverPublicId: cover?.publicId ?? null, createdAt: Number.isNaN(at.getTime()) ? now : at },
      });
      res.added++;
    } catch { res.skipped++; } // trùng do hai lần chạy chồng nhau
  }
  return res;
}
