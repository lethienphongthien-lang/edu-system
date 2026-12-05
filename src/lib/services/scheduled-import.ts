import "server-only";
import { db } from "@/lib/db";
import { UserError } from "@/lib/action";
import { findDate, htmlToTextWithImages, IMPORT_KINDS, parseDocument, splitPosts } from "@/lib/import-parse";
import { aiNormalize } from "@/lib/services/ai-posts";
import { deleteImage, deliveryBase, isOwnPublicId, uploadImage } from "@/lib/cloudinary";
import type { ArticleKind } from "@prisma/client";

export const MAX_FILES = 30;
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_IMAGES_PER_FILE = 20;
const IMG_MAX_BYTES = 5 * 1024 * 1024;

export type Uploaded = { name: string; publicId?: string; url?: string; b64?: string }; // b64: tệp nhỏ gửi thẳng khi không tải được lên Cloudinary
type FileContent = { text: string; images: Map<string, string>; dropped: number }; // images: url Cloudinary -> publicId

/** Tệp đã được trình duyệt tải thẳng lên Cloudinary (thư mục documents). Chỉ nhận đúng tệp của hệ thống, rồi đọc và dọn tệp tạm. */
async function readUploaded(u: Uploaded): Promise<FileContent> {
  let buf: Buffer;
  if (u.b64) {
    buf = Buffer.from(u.b64, "base64");
  } else {
    const prefix = `${deliveryBase()}${process.env.CLOUDINARY_CLOUD_NAME}/raw/upload/`;
    if (!u.publicId || !u.url || !isOwnPublicId(u.publicId, "documents") || !u.url.startsWith(prefix) || !u.url.endsWith(u.publicId)) throw new UserError("Tệp tải lên không hợp lệ");
    const res = await fetch(u.url, { signal: AbortSignal.timeout(30_000), cache: "no-store" });
    if (!res.ok) throw new UserError("Không đọc được tệp đã tải lên");
    buf = Buffer.from(await res.arrayBuffer());
  }
  if (buf.length > MAX_BYTES) throw new UserError("Tệp quá 10MB");
  const name = u.name.toLowerCase();
  if (name.endsWith(".txt") || name.endsWith(".md")) return { text: buf.toString("utf8").replace(/^\uFEFF/, ""), images: new Map(), dropped: 0 };
  if (!name.endsWith(".docx")) throw new UserError("Chưa hỗ trợ định dạng này (chỉ .docx, .txt, .md)");
  const mammoth = (await import("mammoth")).default;
  const images = new Map<string, string>();
  let dropped = 0;
  const out = await mammoth.convertToHtml({ buffer: buf }, {
    convertImage: mammoth.images.imgElement(async (img) => {
      if (images.size >= MAX_IMAGES_PER_FILE) { dropped++; return { src: "" }; }
      try {
        const data = await img.readAsBuffer();
        if (data.length > IMG_MAX_BYTES || !/^image\/(png|jpe?g|gif|webp)$/.test(img.contentType)) { dropped++; return { src: "" }; } // bỏ ảnh quá lớn hoặc định dạng lạ (emf, wmf)
        const up = await uploadImage(data, "activities");
        images.set(up.secure_url, up.public_id);
        return { src: up.secure_url };
      } catch { dropped++; return { src: "" }; }
    }),
  });
  return { text: htmlToTextWithImages(out.value), images, dropped };
}

const tokenUrls = (t: string) => [...t.matchAll(/\[\[IMG:(\S+?)\]\]/g)].map((m) => m[1]);
const stripTokens = (t: string) => t.replace(/\[\[IMG:\S+?\]\]/g, "");

export { MAX_FILES as IMPORT_MAX_FILES };

/** Đọc các tệp đã tải lên Cloudinary và tạo mục chờ đăng. Tệp/bài lỗi được báo riêng, không làm hỏng cả lô. */
export async function importFiles(o: { adminId: string; kind: ArticleKind; defaultDate?: string; useAi: boolean; files: Uploaded[] }): Promise<{ added: number; errors: string[] }> {
    const { kind, useAi, files } = o;
    const admin = { id: o.adminId };
    const defDate = o.defaultDate ? findDate(o.defaultDate) : null;
    let aiUsed = 0;
    let added = 0;
    const errors: string[] = [];
    for (const f of files) {
      const name = String(f.name ?? "").slice(0, 200);
      let content: FileContent | null = null;
      const keep = new Set<string>(); // ảnh đã gắn vào bài thành công
      try {
        content = await readUploaded({ name, publicId: f.publicId ? String(f.publicId) : undefined, url: f.url ? String(f.url) : undefined, b64: f.b64 });
        const text = content.text;
        if (content.dropped) errors.push(`${name}: ${content.dropped} ảnh không đưa được vào bài (Cloudinary lỗi, ảnh quá 5MB hoặc định dạng lạ)`);
        if (!stripTokens(text).trim()) throw new UserError("Tệp không có nội dung");
        const blocks = splitPosts(text);
        const multi = blocks.length > 1;
        for (const [n, block] of blocks.entries()) {
          const label = multi ? `${name} (bài ${n + 1})` : name;
          try {
            const p = parseDocument(name, block);
            let { title, summary, date } = { title: p.title, summary: p.summary, date: p.date };
            if (useAi && aiUsed < 20) { // cơ chế 1: AI chuẩn hóa tiêu đề, tóm tắt, tìm ngày; lỗi AI thì dùng kết quả thường
              aiUsed++;
              try { ({ title, summary, date } = await aiNormalize(stripTokens(block), { title, summary, date })); } catch { /* giữ bản đọc thường */ }
            }
            date = date ?? defDate;
            if (!date) throw new UserError("Không tìm thấy ngày đăng (thêm dòng 'Ngày đăng: dd/mm/yyyy', đặt trong tên tệp, hoặc chọn ngày mặc định)");
            if (!p.contentHtml && !p.cover) throw new UserError("Không có nội dung sau tiêu đề");
            const bodyIds = tokenUrls(block).filter((u) => u !== p.cover).map((u) => content!.images.get(u)).filter((x): x is string => !!x);
            const coverId = p.cover ? content.images.get(p.cover) ?? null : null;
            await db.scheduledPost.create({ data: { kind, title, summary, content: p.contentHtml, scheduledFor: date, sourceName: multi ? label : name, createdById: admin.id, coverUrl: coverId ? p.cover : null, coverPublicId: coverId, imageIds: bodyIds } });
            bodyIds.forEach((x) => keep.add(x)); if (coverId) keep.add(coverId);
            added++;
          } catch (e) {
            errors.push(`${label}: ${e instanceof UserError ? e.message : "không đọc được"}`);
          }
        }
      } catch (e) {
        errors.push(`${name}: ${e instanceof UserError ? e.message : "không đọc được tệp"}`);
      } finally {
        for (const id of content?.images.values() ?? []) if (!keep.has(id)) await deleteImage(id); // ảnh của bài bị loại
        if (f.publicId && !f.b64) await deleteImage(String(f.publicId)); // tệp tạm tải lên Cloudinary
      }
    }
    return { added, errors };
}
