import "server-only";
import { db } from "@/lib/db";
import { generateText } from "@/lib/ai/gemini";
import { SYSTEM } from "@/lib/ai/prompts";
import { cleanContent } from "@/lib/sanitize";
import { findDate, ictMidnight, ictToday, textToHtml } from "@/lib/import-parse";

export type AiPost = { title: string; summary: string | null; contentHtml: string; note: string | null };

const strip = (h: string) => h.replace(/<[^>]+>/g, " ");
const nums = (s: string) => new Set((s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/[.,]/g, "")));
/** Số trong bản AI viết mà bản gốc không có: dấu hiệu AI bịa số liệu, ngày giờ. */
export function extraNumbers(output: string, source: string): string[] {
  const src = nums(source);
  return [...nums(output)].filter((n) => !src.has(n));
}

function parseJson<T>(raw: string): T {
  const t = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  return JSON.parse(t) as T;
}

/** Cơ chế 1: AI đọc bài nhập (tệp), đoán tiêu đề, ngày đăng, viết tóm tắt. KHÔNG sửa nội dung. Ngày AI đoán chỉ nhận nếu chép đúng nguyên văn từ bài. */
export async function aiNormalize(text: string, current: { title: string; summary: string | null; date: Date | null }) {
  const raw = await generateText(SYSTEM, `Đọc bài sau của Đoàn trường và trả về DUY NHẤT một đối tượng JSON:
{"title": "tiêu đề ngắn gọn, rõ ràng, tối đa 90 ký tự (giữ tiêu đề cũ nếu đã tốt)",
 "summary": "tóm tắt 1-2 câu, tối đa 300 ký tự, văn bản thuần, không thêm thông tin ngoài bài",
 "dateQuote": "nếu bài có nêu NGÀY ĐĂNG hoặc ngày ban hành thì chép NGUYÊN VĂN cụm ngày đó (vd 12/12/2026), nếu không có thì để chuỗi rỗng"}
Tiêu đề hiện tại: "${current.title}"
Bài:
"""
${text.slice(0, 6000)}
"""`, { maxTokens: 600, temperature: 0.1, json: true });
  const j = parseJson<{ title?: string; summary?: string; dateQuote?: string }>(raw);
  const title = (j.title ?? "").trim().slice(0, 200) || current.title;
  const summary = current.summary ?? ((j.summary ?? "").trim().slice(0, 300) || null);
  let date = current.date;
  const q = (j.dateQuote ?? "").trim();
  if (!date && q && text.includes(q)) date = findDate(q);
  return { title, summary, date };
}

/** Cơ chế 2: viết lại bài Facebook thành bản tin trang trọng; bị loại (trả null) nếu AI thêm số liệu không có trong bài gốc. */
export async function aiRewriteFacebook(message: string): Promise<AiPost | null> {
  const raw = await generateText(SYSTEM, `Viết lại bài đăng Facebook sau của Đoàn trường thành một bản tin trang trọng cho cổng thông tin. GIỮ NGUYÊN mọi số liệu, tên người, ngày giờ, địa điểm; KHÔNG thêm thông tin nào không có trong bài; bỏ emoji, hashtag, lời kêu gọi tương tác kiểu mạng xã hội.
Trả về DUY NHẤT một đối tượng JSON: {"title": "tối đa 90 ký tự", "summary": "1-2 câu, tối đa 300 ký tự, văn bản thuần", "content": "nội dung HTML chỉ dùng <p>, <ul>, <li>, <strong>"}
Bài gốc:
"""
${message.slice(0, 5000)}
"""`, { maxTokens: 2000, temperature: 0.3, json: true });
  const j = parseJson<{ title?: string; summary?: string; content?: string }>(raw);
  if (!j.title || !j.content) return null;
  const html = cleanContent(j.content);
  if (extraNumbers(`${j.title} ${j.summary ?? ""} ${strip(html)}`, message).length) return null;
  return { title: j.title.trim().slice(0, 200), summary: j.summary?.trim().slice(0, 300) || null, contentHtml: html, note: "AI viết lại từ bài Facebook; hãy đối chiếu với bài gốc trước khi duyệt." };
}

/** Số tuần ISO + năm theo giờ Việt Nam, dùng làm khóa chống tạo trùng. */
export function weekKey(now = new Date()): string {
  const d = new Date(now.getTime() + 7 * 3600_000);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const wk = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400_000 + 1) / 7);
  return `digest-${y}-W${String(wk).padStart(2, "0")}`;
}

/**
 * Cơ chế 4: bản tin tuần do AI diễn đạt từ DỮ LIỆU CÓ THẬT trong hệ thống (điểm thi đua 7 ngày qua, sự kiện 7 ngày tới).
 * AI chỉ viết lại các dữ kiện này. Vào hàng chờ duyệt; mỗi tuần chỉ tạo một bản (autoKey).
 */
export async function createWeeklyDigest(now = new Date(), createdById: string | null = null): Promise<{ created: boolean; reason?: string }> {
  const key = weekKey(now);
  if (await db.scheduledPost.findUnique({ where: { autoKey: key }, select: { id: true } })) return { created: false, reason: "Tuần này đã có bản tin" };
  const from = new Date(now.getTime() - 7 * 86400_000), to = new Date(now.getTime() + 7 * 86400_000);
  const [pts, depts, events] = await Promise.all([
    db.emulationRecord.groupBy({ by: ["departmentId"], where: { recordedAt: { gte: from, lte: now } }, _sum: { points: true } }),
    db.department.findMany({ where: { graduatedAt: null, deletedAt: null, isTeacher: false }, select: { id: true, name: true } }),
    db.article.findMany({ where: { kind: "EVENT", published: true, eventAt: { gte: now, lte: to } }, orderBy: { eventAt: "asc" }, take: 8, select: { title: true, eventAt: true, eventLocation: true } }),
  ]);
  const name = new Map(depts.map((d) => [d.id, d.name]));
  const rank = pts.map((p) => ({ name: name.get(p.departmentId), points: p._sum.points ?? 0 })).filter((r) => r.name).sort((a, b) => b.points - a.points).slice(0, 5);
  if (!rank.length && !events.length) return { created: false, reason: "Chưa có dữ liệu thi đua hay sự kiện trong tuần để viết bản tin" };
  const vn = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10).split("-").reverse().join("/");
  const facts = [
    `Tuần từ ${vn(from)} đến ${vn(now)}.`,
    rank.length ? `Điểm thi đua Chi đoàn được ghi nhận trong tuần (cao đến thấp): ${rank.map((r) => `${r.name}: ${r.points} điểm`).join("; ")}.` : "Tuần này chưa ghi nhận điểm thi đua.",
    events.length ? `Sự kiện sắp diễn ra: ${events.map((e) => `${e.title} (${vn(e.eventAt!)}${e.eventLocation ? `, tại ${e.eventLocation}` : ""})`).join("; ")}.` : "Chưa có sự kiện nào được lên lịch trong 7 ngày tới.",
  ].join("\n");
  const raw = await generateText(SYSTEM, `Viết "Bản tin tuần" của Đoàn trường dựa CHỈ trên các dữ kiện dưới đây. Không thêm số liệu, tên, sự kiện nào khác. Giọng văn tích cực, ngắn gọn, khích lệ các Chi đoàn.
Trả về DUY NHẤT một đối tượng JSON: {"title": "tối đa 90 ký tự", "summary": "1-2 câu", "content": "HTML chỉ dùng <p>, <ul>, <li>, <strong>"}
Dữ kiện:
"""
${facts}
"""`, { maxTokens: 1500, temperature: 0.5, json: true });
  const j = parseJson<{ title?: string; summary?: string; content?: string }>(raw);
  if (!j.title || !j.content) return { created: false, reason: "AI trả về nội dung không đầy đủ" };
  const html = cleanContent(j.content);
  const extra = extraNumbers(`${j.title} ${strip(html)}`, facts);
  await db.scheduledPost.create({
    data: {
      status: "REVIEW", kind: "NEWS", title: j.title.trim().slice(0, 200), summary: j.summary?.trim().slice(0, 300) || null, content: html,
      scheduledFor: ictMidnight(+ictToday(now).slice(0, 4), +ictToday(now).slice(5, 7), +ictToday(now).slice(8, 10))!, sourceName: "Bản tin tuần (AI)", aiDrafted: true, autoKey: key, createdById,
      aiNote: extra.length ? `AI viết từ dữ liệu hệ thống. CẢNH BÁO: có số không có trong dữ liệu (${extra.slice(0, 6).join(", ")}), hãy kiểm tra.` : "AI viết từ dữ liệu thi đua và sự kiện trong hệ thống; hãy đọc lại trước khi duyệt.",
    },
  });
  return { created: true };
}

export { textToHtml };
