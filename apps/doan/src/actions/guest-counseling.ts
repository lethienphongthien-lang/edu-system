"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { requireRole, requireUser } from "@/lib/auth/session";
import { notifyUser, notifyUsers } from "@/lib/notify";
import { COUNSELING } from "@/lib/guest";

const text = z.string().trim().min(10, "Hãy viết ít nhất 10 ký tự").max(2000, "Tối đa 2000 ký tự");

async function guest() {
  const user = await requireUser({ allowGuest: true });
  if (user.role !== "GUEST") throw new UserError("Chức năng này dành cho tài khoản khách");
  return user;
}

async function notifyAdmins(title: string, body: string, link: string) {
  const admins = await db.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  await notifyUsers(admins.map((a) => a.id), { type: "SYSTEM", title, body: body.slice(0, 80), link });
}

/** Khách gửi thư tư vấn mới (không có threadId) hoặc nhắn thêm vào thư đã gửi. Admin trả lời trong cùng hộp thư. */
export async function sendCounselingAction(input: { content: string; threadId?: string }) {
  return run<{ id: string }>(async () => {
    const user = await guest();
    const content = text.parse(input.content);
    if (input.threadId) {
      const thread = await db.feedback.findFirst({ where: { id: input.threadId, userId: user.id, category: COUNSELING }, select: { id: true } });
      if (!thread) throw new UserError("Không tìm thấy thư");
      const today = await db.feedbackMessage.count({ where: { feedbackId: thread.id, fromStaff: false, createdAt: { gte: new Date(Date.now() - 86400_000) } } });
      if (today >= 20) throw new UserError("Bạn đã nhắn nhiều trong hôm nay, hãy quay lại vào ngày mai");
      await db.$transaction([
        db.feedbackMessage.create({ data: { feedbackId: thread.id, fromStaff: false, authorId: user.id, content } }),
        db.feedback.update({ where: { id: thread.id }, data: { status: "NEW", guestSeenAt: new Date() } }), // thư có tin mới: hiện lại như thư mới cho Admin
      ]);
      await notifyAdmins("Khách nhắn thêm trong thư tư vấn", content, `/counseling/${thread.id}`);
      revalidatePath(`/khach/tu-van/${thread.id}`);
      return { data: { id: thread.id }, message: "Đã gửi" };
    }
    const recent = await db.feedback.count({ where: { userId: user.id, category: COUNSELING, createdAt: { gte: new Date(Date.now() - 86400_000) } } });
    if (recent >= 5) throw new UserError("Bạn đã gửi nhiều thư trong hôm nay, hãy quay lại vào ngày mai");
    const f = await db.feedback.create({ data: { category: COUNSELING, content, userId: user.id, guestSeenAt: new Date() } });
    await notifyAdmins("Có thư tư vấn tâm lý mới (có hộp thư riêng)", content, `/counseling/${f.id}`);
    await audit(user.id, "guest.counseling.send", "Feedback", f.id);
    revalidatePath("/khach/tu-van");
    return { data: { id: f.id }, message: "Đã gửi. Thư của bạn chỉ Ban chấp hành đọc được; phản hồi sẽ hiện ngay trong hộp thư này." };
  });
}

/** Admin trả lời thư tư vấn có hộp thư (thư ẩn danh không có nơi gửi phản hồi). */
export async function replyCounselingAction(feedbackId: string, content: string) {
  return run(async () => {
    const admin = await requireRole(["ADMIN"]);
    const body = text.parse(content);
    const f = await db.feedback.findUnique({ where: { id: feedbackId }, select: { id: true, userId: true, category: true } });
    if (!f || f.category !== COUNSELING) throw new UserError("Không tìm thấy thư");
    if (!f.userId) throw new UserError("Đây là thư ẩn danh, không có hộp thư để gửi phản hồi");
    await db.$transaction([
      db.feedbackMessage.create({ data: { feedbackId, fromStaff: true, authorId: admin.id, content: body } }),
      db.feedback.update({ where: { id: feedbackId }, data: { status: "READ" } }),
    ]);
    await notifyUser(f.userId, { type: "SYSTEM", title: "Có phản hồi cho thư tư vấn của bạn", body: body.slice(0, 80), link: `/khach/tu-van/${feedbackId}` });
    await audit(admin.id, "counseling.reply", "Feedback", feedbackId);
    revalidatePath(`/counseling/${feedbackId}`);
    return { message: "Đã gửi phản hồi" };
  });
}
