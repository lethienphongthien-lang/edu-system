"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { run, UserError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { requireRole, requireUser } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/permissions";
import { notifyUsers } from "@/lib/notify";
import { getT } from "@/lib/i18n/server";
import type { TFn } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/translate";
import { APPROVE_ALL_LIMIT, approveTransfers, cancelTransfer, rejectTransfer, submitTransfer, TransferError, type ApprovedTransfer } from "@/lib/services/transfer";

const refresh = () => { for (const p of ["/profile", "/approvals", "/dashboard", "/members"]) revalidatePath(p); };

/** Đổi lỗi nghiệp vụ của dịch vụ thành thông báo theo ngôn ngữ người dùng. */
async function translated<T>(t: TFn, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof TransferError) throw new UserError(t(e.key as MessageKey));
    throw e;
  }
}

/** Ghi nhật ký và báo cho đoàn viên sau khi BCH duyệt. */
async function afterApproved(items: ApprovedTransfer[], adminId: string) {
  for (const it of items) await audit(adminId, "member.transfer_approve", "Member", it.memberId, { name: it.fullName, destination: it.destination });
  await Promise.all(items.map((it) => notifyUsers([it.userId], { type: "SYSTEM", title: "Đã duyệt chuyển sinh hoạt Đoàn", body: `Hồ sơ của bạn đã chuyển đến ${it.destination}`, link: "/profile" })));
}

/** Đoàn viên bấm "Chuyển sinh hoạt Đoàn" và nhập nơi chuyển đến; yêu cầu nằm trong Hàng chờ duyệt của Ban chấp hành. */
export async function requestTransferAction(input: { destination: string }) {
  return run<{ id: string }>(async () => {
    const t = await getT();
    const user = await requireUser();
    if (!user.memberId) throw new ForbiddenError();
    const { request, member } = await translated(t, () => submitTransfer(user.memberId!, input?.destination));
    await audit(user.id, "member.transfer_request", "Member", member.id, { name: member.fullName, destination: request.destination });
    const admins = await db.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
    await notifyUsers(admins.map((a) => a.id), { type: "SYSTEM", title: "Đoàn viên xin chuyển sinh hoạt Đoàn", body: `${member.fullName} · chuyển đến ${request.destination}`, link: "/approvals" });
    refresh();
    return { data: { id: request.id }, message: t("xfer.sent") };
  });
}

/** Đoàn viên rút lại yêu cầu của mình khi chưa được duyệt. */
export async function cancelTransferAction(requestId: string) {
  return run(async () => {
    const t = await getT();
    const user = await requireUser();
    if (!user.memberId) throw new ForbiddenError();
    await translated(t, () => cancelTransfer(user.memberId!, requestId));
    await audit(user.id, "member.transfer_cancel", "Member", user.memberId);
    refresh();
    return { message: t("xfer.withdrawn") };
  });
}

/** BCH duyệt một yêu cầu. */
export async function approveTransferAction(requestId: string) {
  return run(async () => {
    const t = await getT();
    const admin = await requireRole(["ADMIN"]);
    const { approved, skipped } = await approveTransfers([requestId], admin.id);
    if (!approved.length) throw new UserError(t(skipped[0]?.reason === "ineligible" ? "xfer.err.ineligible" : "xfer.err.handled"));
    await afterApproved(approved, admin.id);
    refresh();
    return { message: t("xfer.appr.approved", { name: approved[0].fullName, dest: approved[0].destination }) };
  });
}

/** BCH bấm "Duyệt tất cả": duyệt đúng các yêu cầu đang hiển thị trong danh sách (không kéo theo yêu cầu mới đến sau đó). */
export async function approveAllTransfersAction(requestIds: string[]) {
  return run<{ approved: number; skipped: number }>(async () => {
    const t = await getT();
    const admin = await requireRole(["ADMIN"]);
    const ids = z.array(z.string().min(1).max(40)).max(APPROVE_ALL_LIMIT).parse(requestIds ?? []);
    if (!ids.length) throw new UserError(t("xfer.err.handled"));
    const { approved, skipped } = await approveTransfers(ids, admin.id);
    await afterApproved(approved, admin.id);
    refresh();
    return {
      data: { approved: approved.length, skipped: skipped.length },
      message: skipped.length ? t("xfer.appr.approvedAllSkipped", { n: approved.length, s: skipped.length }) : t("xfer.appr.approvedAll", { n: approved.length }),
    };
  });
}

/** BCH từ chối, có thể kèm lý do. */
export async function rejectTransferAction(requestId: string, reason: string) {
  return run(async () => {
    const t = await getT();
    const admin = await requireRole(["ADMIN"]);
    const why = z.string().trim().max(300).parse(reason ?? "");
    const { request } = await translated(t, () => rejectTransfer(requestId, admin.id, why));
    await audit(admin.id, "member.transfer_reject", "Member", request.memberId, { name: request.member.fullName, destination: request.destination, reason: why });
    await notifyUsers([request.member.userId], { type: "SYSTEM", title: "Yêu cầu chuyển sinh hoạt Đoàn bị từ chối", body: `${request.destination}${why ? `. Lý do: ${why}` : ""}`, link: "/profile" });
    refresh();
    return { message: t("xfer.appr.rejected") };
  });
}
