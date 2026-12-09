import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/**
 * Chuyển sinh hoạt Đoàn (rút sổ). Đoàn viên chỉ nhập nơi chuyển đến; Ban chấp hành duyệt ở "Hàng chờ duyệt".
 * Lõi nghiệp vụ không phụ thuộc request (không đọc cookie/phiên) để kiểm thử được; kiểm tra quyền, nhật ký và thông báo nằm ở actions/transfer.ts.
 */

type Client = typeof db | Prisma.TransactionClient;

/** Lỗi nghiệp vụ: `key` là khóa i18n để action dịch ra thông báo cho người dùng. */
export class TransferError extends Error {
  constructor(public key: string) {
    super(key);
    this.name = "TransferError";
  }
}

export const DESTINATION_MIN = 2;
export const DESTINATION_MAX = 200;
/** Số yêu cầu tối đa xử lý trong một lần "Duyệt tất cả". */
export const APPROVE_ALL_LIMIT = 200;

/** Gọn khoảng trắng; ném lỗi nếu quá ngắn hoặc quá dài. */
export function normalizeDestination(raw: unknown): string {
  const text = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (text.length < DESTINATION_MIN) throw new TransferError("xfer.err.destShort");
  if (text.length > DESTINATION_MAX) throw new TransferError("xfer.err.destLong");
  return text;
}

/** Đoàn viên gửi yêu cầu. Chỉ đoàn viên đang sinh hoạt, không giữ chức vụ, chưa có yêu cầu nào đang chờ. */
export async function submitTransfer(memberId: string, destinationRaw: unknown, client: Client = db) {
  const destination = normalizeDestination(destinationRaw);
  const m = await client.member.findUnique({
    where: { id: memberId },
    select: { id: true, fullName: true, status: true, isDoanVien: true, deletedAt: true, user: { select: { role: true, status: true } } },
  });
  if (!m || m.deletedAt) throw new TransferError("xfer.err.noMember");
  if (!m.isDoanVien) throw new TransferError("xfer.err.notDoanVien");
  if (m.user.role !== "MEMBER") throw new TransferError("xfer.err.hasOffice");
  if (m.status !== "ACTIVE") throw new TransferError("xfer.err.notActive");
  if (await client.transferRequest.findFirst({ where: { memberId, status: "PENDING" }, select: { id: true } })) throw new TransferError("xfer.err.pending");
  try {
    const request = await client.transferRequest.create({ data: { memberId, destination } });
    return { request, member: m };
  } catch (e) {
    // Hai lần bấm cùng lúc: chỉ mục duy nhất (memberId, PENDING) ở DB chặn bản thứ hai.
    if ((e as { code?: string }).code === "P2002") throw new TransferError("xfer.err.pending");
    throw e;
  }
}

/** Đoàn viên rút lại yêu cầu của chính mình khi còn đang chờ duyệt. */
export async function cancelTransfer(memberId: string, requestId: string, client: Client = db) {
  const r = await client.transferRequest.deleteMany({ where: { id: requestId, memberId, status: "PENDING" } });
  if (!r.count) throw new TransferError("xfer.err.notPending");
}

export type ApprovedTransfer = { requestId: string; memberId: string; userId: string; fullName: string; destination: string };
export type SkippedTransfer = { requestId: string; reason: "handled" | "ineligible" };

/**
 * Duyệt các yêu cầu đang chờ (theo danh sách id hoặc "all"). Mỗi yêu cầu xử lý trong một giao dịch riêng:
 * đổi trạng thái yêu cầu và chuyển hồ sơ đoàn viên sang "Đã chuyển sinh hoạt". Yêu cầu đã được xử lý trước đó,
 * hoặc đoàn viên không còn đủ điều kiện (đã ra trường, bị xóa, được giao chức vụ...), được bỏ qua và báo lại.
 */
export async function approveTransfers(which: string[] | "all", reviewerId: string) {
  const ids = which === "all"
    ? (await db.transferRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: APPROVE_ALL_LIMIT, select: { id: true } })).map((r) => r.id)
    : which;
  const approved: ApprovedTransfer[] = [];
  const skipped: SkippedTransfer[] = [];
  for (const id of ids) {
    const outcome = await db.$transaction(async (tx) => {
      const req = await tx.transferRequest.findUnique({
        where: { id },
        include: { member: { select: { id: true, userId: true, fullName: true, status: true, deletedAt: true, user: { select: { role: true } } } } },
      });
      if (!req || req.status !== "PENDING") return { ok: false as const, reason: "handled" as const };
      const m = req.member;
      if (m.deletedAt || m.status !== "ACTIVE" || m.user.role !== "MEMBER") return { ok: false as const, reason: "ineligible" as const };
      const claimed = await tx.transferRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED", reviewedById: reviewerId, reviewedAt: new Date() } });
      if (!claimed.count) return { ok: false as const, reason: "handled" as const };
      await tx.member.update({ where: { id: m.id }, data: { status: "TRANSFERRED" } });
      return { ok: true as const, item: { requestId: id, memberId: m.id, userId: m.userId, fullName: m.fullName, destination: req.destination } };
    });
    if (outcome.ok) approved.push(outcome.item);
    else skipped.push({ requestId: id, reason: outcome.reason });
  }
  return { approved, skipped };
}

/** BCH từ chối kèm lý do (tùy chọn). */
export async function rejectTransfer(requestId: string, reviewerId: string, reason: string, client: Client = db) {
  const why = reason.trim().slice(0, 300);
  const req = await client.transferRequest.findUnique({ where: { id: requestId }, include: { member: { select: { userId: true, fullName: true } } } });
  if (!req || req.status !== "PENDING") throw new TransferError("xfer.err.handled");
  const r = await client.transferRequest.updateMany({ where: { id: requestId, status: "PENDING" }, data: { status: "REJECTED", reviewedById: reviewerId, reviewedAt: new Date(), rejectReason: why || null } });
  if (!r.count) throw new TransferError("xfer.err.handled");
  return { request: req, reason: why };
}

/** Trạng thái chuyển sinh hoạt của một đoàn viên, dùng cho trang cá nhân. */
export async function transferStateOf(memberId: string, client: Client = db) {
  const [pending, latest] = await Promise.all([
    client.transferRequest.findFirst({ where: { memberId, status: "PENDING" }, orderBy: { createdAt: "desc" } }),
    client.transferRequest.findFirst({ where: { memberId, status: { in: ["APPROVED", "REJECTED"] } }, orderBy: { createdAt: "desc" } }),
  ]);
  return { pending, latest };
}

/** Các yêu cầu đang chờ cho BCH, cũ nhất lên trước. */
export function pendingTransfers(client: Client = db) {
  return client.transferRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: { member: { select: { code: true, fullName: true, department: { select: { name: true } }, class: { select: { name: true } } } } },
  });
}
