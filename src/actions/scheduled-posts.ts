"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/session";
import { invalidatePublic } from "@/lib/public-cache";
import { ictMidnight, IMPORT_KINDS } from "@/lib/import-parse";
import { facebookConfigured, importFacebookPosts } from "@/lib/services/facebook-import";
import { aiConfigured } from "@/lib/ai/gemini";
import { takeAiQuota } from "@/lib/ai/quota";
import { createWeeklyDigest } from "@/lib/services/ai-posts";
import { ictToday } from "@/lib/import-parse";
import { deleteImage } from "@/lib/cloudinary";
import { IMPORT_MAX_FILES, importFiles, type Uploaded } from "@/lib/services/scheduled-import";
import { publishDuePosts } from "@/lib/services/scheduled-posts";
import type { ArticleKind } from "@prisma/client";

/** Tải nhiều tệp: mỗi tệp (hoặc mỗi bài trong tệp) thành một mục chờ đăng. Tệp lỗi được báo riêng, không làm hỏng cả lô. */
export async function importUploadedAction(input: { kind: string; defaultDate?: string; useAi?: boolean; files: Uploaded[] }) {
  return run<{ added: number; errors: string[] }>(async () => {
    const admin = await requireRole(["ADMIN"]);
    const files = Array.isArray(input.files) ? input.files : [];
    if (!files.length) throw new UserError("Chưa chọn tệp nào");
    if (files.length > IMPORT_MAX_FILES) throw new UserError(`Tối đa ${IMPORT_MAX_FILES} tệp mỗi lần`);
    const inlineBytes = files.reduce((n, f) => n + (f.b64?.length ?? 0), 0);
    if (inlineBytes > 5 * 1024 * 1024) throw new UserError("Tệp gửi trực tiếp quá lớn, hãy kiểm tra cấu hình Cloudinary");
    // Loại bài do tab đang mở quyết định: mọi tệp trong lần tải này thuộc loại đó
    if (!IMPORT_KINDS.includes(input.kind as ArticleKind)) throw new UserError("Loại bài không hợp lệ");
    let useAi = aiConfigured(); // AI chuẩn hóa tự bật khi có khóa; hết hạn mức thì bỏ qua AI, vẫn nhập bình thường
    if (useAi) { try { await takeAiQuota(admin.id, "ai.assist", 150); } catch { useAi = false; } }
    const { added, errors } = await importFiles({ adminId: admin.id, kind: input.kind as ArticleKind, defaultDate: input.defaultDate || ictToday(), useAi, files });
    if (useAi && added) await audit(admin.id, "ai.assist", "ScheduledPost", null, { mode: "normalize", files: files.length });
    if (added) await audit(admin.id, "scheduled.upload", "ScheduledPost", null, { added, failed: errors.length });
    revalidatePath("/cms/dang-tu-dong");
    return { data: { added, errors }, message: `Đã thêm ${added} bài vào hàng đợi${errors.length ? `, ${errors.length} cảnh báo` : ""}` };
  });
}

export async function setScheduledDateAction(id: string, dateStr: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    const date = m && ictMidnight(+m[1], +m[2], +m[3]);
    if (!date) throw new UserError("Ngày không hợp lệ");
    const r1 = await db.scheduledPost.updateMany({ where: { id, status: "REVIEW" }, data: { scheduledFor: date } });
    const r = r1.count ? r1 : await db.scheduledPost.updateMany({ where: { id, status: { in: ["PENDING", "FAILED"] } }, data: { scheduledFor: date, status: "PENDING", error: null } });
    if (!r.count) throw new UserError("Không đổi được: bài đã đăng hoặc đã hủy");
    await audit(admin.id, "scheduled.reschedule", "ScheduledPost", id, { date: dateStr });
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã đổi ngày đăng" };
  });
}

export async function publishScheduledNowAction(id: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    await db.scheduledPost.updateMany({ where: { id, status: "FAILED" }, data: { status: "PENDING", error: null } });
    const r = await publishDuePosts(new Date(), id);
    if (!r.published) throw new UserError("Không đăng được (đã đăng, đã hủy hoặc nội dung lỗi)");
    await audit(admin.id, "scheduled.publishNow", "ScheduledPost", id);
    invalidatePublic();
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã đăng bài" };
  });
}

/** Bài chưa đăng bị hủy/xóa: dọn ảnh đã tải lên Cloudinary cho bài đó. */
async function dropImages(id: string) {
  const p = await db.scheduledPost.findUnique({ where: { id }, select: { status: true, coverPublicId: true, imageIds: true } });
  if (!p || p.status === "PUBLISHED") return;
  for (const x of [p.coverPublicId, ...p.imageIds]) await deleteImage(x);
  await db.scheduledPost.update({ where: { id }, data: { coverPublicId: null, coverUrl: null, imageIds: [] } });
}

export async function cancelScheduledAction(id: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    await dropImages(id);
    const r = await db.scheduledPost.updateMany({ where: { id, status: { in: ["REVIEW", "PENDING", "FAILED"] } }, data: { status: "CANCELLED" } });
    if (!r.count) throw new UserError("Không hủy được");
    await audit(admin.id, "scheduled.cancel", "ScheduledPost", id);
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã hủy" };
  });
}

export async function deleteScheduledAction(id: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    await dropImages(id);
    const r = await db.scheduledPost.deleteMany({ where: { id, fbPostId: null, status: { in: ["CANCELLED", "FAILED", "PUBLISHED"] } } }) // bài Facebook giữ lại để không bị nhập lại;
    if (!r.count) throw new UserError("Hãy hủy bài trước khi xóa");
    await audit(admin.id, "scheduled.delete", "ScheduledPost", id);
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã xóa khỏi danh sách" };
  });
}

/** Admin duyệt bài lấy từ Facebook: đưa vào lịch (đăng 8h sáng ngày đã chọn) hoặc đăng ngay. */
export async function approveFacebookAction(id: string, now: boolean, kind?: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    const k = kind && IMPORT_KINDS.includes(kind as ArticleKind) ? (kind as ArticleKind) : undefined;
    const r = await db.scheduledPost.updateMany({ where: { id, status: "REVIEW" }, data: { status: "PENDING", ...(k ? { kind: k } : {}) } });
    if (!r.count) throw new UserError("Bài không còn ở trạng thái chờ duyệt");
    await audit(admin.id, "scheduled.approve", "ScheduledPost", id, { now });
    if (now) {
      const p = await publishDuePosts(new Date(), id);
      if (!p.published) throw new UserError("Không đăng được bài này");
      invalidatePublic();
    }
    revalidatePath("/cms/dang-tu-dong");
    return { message: now ? "Đã duyệt và đăng" : "Đã duyệt, sẽ đăng lúc 8h sáng ngày đã chọn" };
  });
}

export async function importFacebookNowAction() {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    if (!facebookConfigured()) throw new UserError("Chưa cấu hình FB_PAGE_ID và FB_PAGE_TOKEN trên máy chủ");
    const r = await importFacebookPosts();
    if (r.error) throw new UserError(r.error);
    await audit(admin.id, "scheduled.facebook", "ScheduledPost", null, { added: r.added, fetched: r.fetched });
    revalidatePath("/cms/dang-tu-dong");
    return { message: r.added ? `Đã lấy ${r.added} bài mới từ Facebook, đang chờ duyệt` : "Không có bài mới trên Facebook" };
  });
}

export async function setScheduledKindAction(id: string, kind: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    if (!IMPORT_KINDS.includes(kind as ArticleKind)) throw new UserError("Loại bài không hợp lệ");
    const r = await db.scheduledPost.updateMany({ where: { id, status: { in: ["REVIEW", "PENDING", "FAILED"] } }, data: { kind: kind as ArticleKind } });
    if (!r.count) throw new UserError("Không đổi được loại: bài đã đăng hoặc đã hủy");
    await audit(admin.id, "scheduled.setKind", "ScheduledPost", id, { kind });
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã đổi loại bài" };
  });
}

/** Cơ chế 4 (bấm tay): tạo bản tin tuần từ dữ liệu thi đua và sự kiện. */
export async function weeklyDigestNowAction() {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    if (!aiConfigured()) throw new UserError("Chưa bật trợ lý AI: cần cấu hình GEMINI_API_KEY");
    await takeAiQuota(admin.id, "ai.assist", 40);
    const r = await createWeeklyDigest(new Date(), admin.id);
    if (!r.created) throw new UserError(r.reason ?? "Không tạo được bản tin");
    await audit(admin.id, "ai.assist", "ScheduledPost", null, { mode: "weeklyDigest" });
    revalidatePath("/cms/dang-tu-dong");
    return { message: "Đã tạo bản tin tuần, đang chờ bạn duyệt" };
  });
}
