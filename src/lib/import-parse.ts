import { ArticleKind } from "@prisma/client";

/** Giờ Việt Nam = UTC+7, không có giờ mùa hè. */
const ICT_MS = 7 * 3600_000;

/** 00:00 giờ Việt Nam của ngày d/m/y, trả về đúng thời điểm UTC. null nếu ngày không tồn tại (31/02...). */
export function ictMidnight(y: number, m: number, d: number): Date | null {
  const t = Date.UTC(y, m - 1, d) - ICT_MS;
  const back = new Date(t + ICT_MS);
  return back.getUTCFullYear() === y && back.getUTCMonth() === m - 1 && back.getUTCDate() === d ? new Date(t) : null;
}

/** Ngày hôm nay (giờ Việt Nam) dạng yyyy-mm-dd. */
export const ictToday = (now = new Date()) => new Date(now.getTime() + ICT_MS).toISOString().slice(0, 10);

/** Tìm ngày trong chuỗi: dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy hoặc yyyy-mm-dd. */
export function findDate(s: string): Date | null {
  const iso = /(?<!\d)(20\d{2})[-_./](\d{1,2})[-_./](\d{1,2})(?!\d)/.exec(s);
  if (iso) { const d = ictMidnight(+iso[1], +iso[2], +iso[3]); if (d) return d; }
  const vn = /(?<!\d)(\d{1,2})[-_./](\d{1,2})[-_./](20\d{2})(?!\d)/.exec(s);
  if (vn) return ictMidnight(+vn[3], +vn[2], +vn[1]);
  return null;
}

const KIND_WORDS: [RegExp, ArticleKind][] = [
  [/thong\s*bao|thông\s*báo/i, "ANNOUNCEMENT"],
  [/ke\s*hoach|kế\s*hoạch/i, "PLAN"],
  [/tin\s*tuc|tin\s*tức|\bnews\b/i, "NEWS"],
  [/su\s*kien|sự\s*kiện/i, "EVENT"],
  [/cau\s*chuyen|câu\s*chuyện/i, "STORY"],
  [/huong\s*nghiep|hướng\s*nghiệp/i, "CAREER"],
  [/tai\s*lieu|tài\s*liệu/i, "DOCUMENT"],
];
// EVENT cần ngày diễn ra + địa điểm, GAME cần đường dẫn nhúng: không tự nhập hàng loạt được.
export const IMPORT_KINDS: ArticleKind[] = ["NEWS", "PLAN", "ANNOUNCEMENT", "STORY", "CAREER", "DOCUMENT"];

export function findKind(s: string): ArticleKind | null {
  for (const [re, k] of KIND_WORDS) if (re.test(s) && IMPORT_KINDS.includes(k)) return k;
  return null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Văn bản thuần -> HTML: dòng trống tách đoạn, dòng đơn giữ xuống dòng. */
export function textToHtml(text: string): string {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => {
    const img = /^\[\[IMG:(\S+?)\]\]$/.exec(p);
    if (img) return `<p><img src="${esc(img[1]).replace(/"/g, "&quot;")}" alt=""></p>`; // ảnh đã tải lên Cloudinary (bộ lọc vẫn kiểm tra nguồn)
    return `<p>${esc(p).replace(/\n/g, "<br>")}</p>`;
  }).join("");
}

/** HTML của mammoth -> văn bản thuần, mỗi ảnh thành một đoạn riêng dạng [[IMG:url]] để các bước đọc sau vẫn dùng chung. */
export function htmlToTextWithImages(html: string): string {
  return html
    .replace(/<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/gi, (_m, src) => `\n\n[[IMG:${src}]]\n\n`)
    .replace(/<\/(p|h[1-6]|li|tr|div|table)>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<\/t[dh]>/gi, " \t ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
}

export type Parsed = { title: string; summary: string | null; contentHtml: string; date: Date | null; kind: ArticleKind | null; cover: string | null; dateFrom: "meta" | "filename" | null };

const META = /^\s*(ngày\s*đăng|ngay\s*dang|loại(?:\s*bài)?|loai|tiêu\s*đề|tieu\s*de|tóm\s*tắt|tom\s*tat)\s*[:：]\s*(.*)$/i;

/**
 * Đọc nội dung đã chuyển thành văn bản thuần.
 * Quy ước (tùy chọn) ở các dòng đầu tệp:
 *   Ngày đăng: 12/12/2026
 *   Loại: Thông báo
 *   Tiêu đề: ...      (không có thì lấy dòng đầu tiên)
 *   Tóm tắt: ...
 * Không có "Ngày đăng" thì tìm ngày trong tên tệp.
 */
export function parseDocument(filename: string, text: string): Parsed {
  const lines = text.replace(/\r/g, "").split("\n");
  let date: Date | null = null, kind: ArticleKind | null = null, title = "", summary: string | null = null;
  let dateFrom: Parsed["dateFrom"] = null;
  const body: string[] = [];
  let inHead = true;
  for (const line of lines) {
    const m = inHead ? META.exec(line) : null;
    if (m) {
      const key = m[1].toLowerCase().replace(/\s+/g, "");
      const val = m[2].trim();
      if (key.startsWith("ngày") || key.startsWith("ngay")) { date = findDate(val); if (date) dateFrom = "meta"; }
      else if (key.startsWith("loại") || key.startsWith("loai")) kind = findKind(val);
      else if (key.startsWith("tiêu") || key.startsWith("tieu")) title = val;
      else summary = val || null;
      continue;
    }
    if (line.trim() && !/^\s*\[\[IMG:/.test(line)) inHead = false; // hết phần đầu khi gặp dòng chữ đầu tiên (ảnh logo đầu tệp không tính)
    body.push(line);
  }
  // Ảnh đứng đầu bài (trước tiêu đề) làm ảnh bìa
  let cover: string | null = null;
  for (;;) {
    while (body.length && !body[0].trim()) body.shift();
    const m = body.length ? /^\s*\[\[IMG:(\S+?)\]\]\s*$/.exec(body[0]) : null;
    if (!m) break;
    cover ??= m[1];
    body.shift();
  }
  if (!title && body.length) title = (body.shift() ?? "").trim();
  if (!title) title = filename.replace(/\.[^.]+$/, "");
  const base = filename.replace(/\.[^.]+$/, "");
  if (!date) { date = findDate(base); if (date) dateFrom = "filename"; }
  if (!kind) kind = findKind(base);
  return { title: title.slice(0, 200), summary: summary?.slice(0, 300) ?? null, contentHtml: textToHtml(body.join("\n")), date, kind, cover, dateFrom };
}

/** Một tệp có thể chứa nhiều bài: tách bằng dòng chỉ gồm ---, === hoặc ___ (từ 3 ký tự). */
export function splitPosts(text: string): string[] {
  return text.replace(/\r/g, "").split(/^[ \t]*(?:-{3,}|={3,}|_{3,})[ \t]*$/m).map((b) => b.trim()).filter(Boolean);
}
