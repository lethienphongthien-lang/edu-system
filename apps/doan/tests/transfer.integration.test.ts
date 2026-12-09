import assert from "node:assert/strict";
import { after, test } from "node:test";
import { db } from "../src/lib/db";
import { approveTransfers, cancelTransfer, normalizeDestination, pendingTransfers, rejectTransfer, submitTransfer, transferStateOf, TransferError } from "../src/lib/services/transfer";

const run = process.env.RUN_TRANSFER_TESTS === "1";
after(async () => db.$disconnect());

/** Chỉ chạy trên DB tạm của máy cá nhân (cùng URL mà src/lib/db dùng), không bao giờ trên DB thật. */
function assertDisposable() {
  const raw = process.env.DATABASE_POOLED_URL || process.env.DATABASE_URL;
  assert.ok(raw, "Thiếu DATABASE_URL");
  const u = new URL(raw);
  const local = ["localhost", "127.0.0.1", ""].includes(u.hostname) || (u.searchParams.get("host") ?? "").startsWith("/");
  assert.ok(local && /test|tmp|check/.test(u.pathname), `Chỉ chạy trên DB tạm cục bộ (tên chứa test/tmp/check), nhưng nhận ${u.hostname}${u.pathname}`);
}

test("chuẩn hóa nơi chuyển đến", () => {
  assert.equal(normalizeDestination("  Đoàn   xã\tSơn Hà  "), "Đoàn xã Sơn Hà");
  assert.throws(() => normalizeDestination(" a "), (e) => e instanceof TransferError && e.key === "xfer.err.destShort");
  assert.throws(() => normalizeDestination(undefined), TransferError);
  assert.throws(() => normalizeDestination("x".repeat(201)), (e) => e instanceof TransferError && e.key === "xfer.err.destLong");
});

test("chuyển sinh hoạt Đoàn: gửi, chờ duyệt, duyệt từng người, duyệt tất cả, từ chối, rút", { skip: !run }, async () => {
  assertDisposable();
  const sfx = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  const mkUser = (n: string, role: "ADMIN" | "MEMBER" | "SECRETARY" = "MEMBER") => db.user.create({ data: { username: `${n}${sfx}`, fullName: `HS ${n}`, passwordHash: "x", role } });
  const dept = await db.department.create({ data: { name: `T${sfx}`, startYear: new Date().getFullYear() - 1 } });
  const cls = await db.class.create({ data: { name: dept.name, departmentId: dept.id } });
  const mkMember = async (n: string, over: { role?: "MEMBER" | "SECRETARY"; isDoanVien?: boolean; status?: "ACTIVE" | "GRADUATED" } = {}) => {
    const u = await mkUser(n, over.role ?? "MEMBER");
    const m = await db.member.create({ data: { userId: u.id, fullName: u.fullName, code: `t${n}${sfx}`, departmentId: dept.id, classId: cls.id, isDoanVien: over.isDoanVien ?? true, status: over.status ?? "ACTIVE" } });
    return { u, m };
  };
  const admin = await mkUser("admin", "ADMIN");
  const [a, b, c, d] = await Promise.all(["a", "b", "c", "d"].map((n) => mkMember(n)));
  const thanhNien = await mkMember("tn", { isDoanVien: false });
  const bithu = await mkMember("bt", { role: "SECRETARY" });
  const ravtruong = await mkMember("rt", { status: "GRADUATED" });
  const key = (e: unknown) => (e instanceof TransferError ? e.key : String(e));
  try {
    // Điều kiện gửi
    await assert.rejects(() => submitTransfer(thanhNien.m.id, "Đoàn xã"), (e) => key(e) === "xfer.err.notDoanVien");
    await assert.rejects(() => submitTransfer(bithu.m.id, "Đoàn xã"), (e) => key(e) === "xfer.err.hasOffice");
    await assert.rejects(() => submitTransfer(ravtruong.m.id, "Đoàn xã"), (e) => key(e) === "xfer.err.notActive");
    await assert.rejects(() => submitTransfer(a.m.id, " "), (e) => key(e) === "xfer.err.destShort");

    // Gửi, và chỉ được một yêu cầu đang chờ (kể cả hai lần bấm cùng lúc)
    const sent = await submitTransfer(a.m.id, "  Đoàn xã   Sơn Hà ");
    assert.equal(sent.request.destination, "Đoàn xã Sơn Hà");
    assert.equal(sent.request.status, "PENDING");
    await assert.rejects(() => submitTransfer(a.m.id, "Nơi khác"), (e) => key(e) === "xfer.err.pending");
    const race = await Promise.allSettled([submitTransfer(b.m.id, "Đoàn Đại học A"), submitTransfer(b.m.id, "Đoàn Đại học B")]);
    assert.equal(race.filter((r) => r.status === "fulfilled").length, 1, "chỉ một yêu cầu thắng khi bấm đồng thời");
    await submitTransfer(c.m.id, "Đoàn phường 1");
    await submitTransfer(d.m.id, "Đoàn huyện");

    // Hàng chờ duyệt: cũ nhất lên trước, kèm thông tin đoàn viên
    const queue = (await pendingTransfers()).filter((r) => r.member.code.endsWith(sfx));
    assert.equal(queue.length, 4);
    assert.equal(queue[0].memberId, a.m.id);
    assert.equal(queue[0].member.department.name, dept.name);

    // Đoàn viên rút yêu cầu của mình; người khác không rút hộ được
    const dReq = queue.find((r) => r.memberId === d.m.id)!;
    await assert.rejects(() => cancelTransfer(c.m.id, dReq.id), (e) => key(e) === "xfer.err.notPending");
    await cancelTransfer(d.m.id, dReq.id);
    assert.equal((await transferStateOf(d.m.id)).pending, null);
    await submitTransfer(d.m.id, "Đoàn huyện (gửi lại)"); // rút xong gửi lại được

    // BCH từ chối c (kèm lý do); c được gửi lại
    const cReq = queue.find((r) => r.memberId === c.m.id)!;
    const rej = await rejectTransfer(cReq.id, admin.id, "  Thiếu giấy giới thiệu  ");
    assert.equal(rej.reason, "Thiếu giấy giới thiệu");
    await assert.rejects(() => rejectTransfer(cReq.id, admin.id, ""), (e) => key(e) === "xfer.err.handled");
    const cState = await transferStateOf(c.m.id);
    assert.equal(cState.pending, null);
    assert.equal(cState.latest?.status, "REJECTED");
    assert.equal(cState.latest?.rejectReason, "Thiếu giấy giới thiệu");
    assert.equal((await db.member.findUniqueOrThrow({ where: { id: c.m.id } })).status, "ACTIVE");
    await submitTransfer(c.m.id, "Đoàn phường 1 (lần 2)");

    // Duyệt một yêu cầu: hồ sơ chuyển sang "Đã chuyển sinh hoạt"
    const one = await approveTransfers([sent.request.id], admin.id);
    assert.equal(one.approved.length, 1);
    assert.equal(one.approved[0].destination, "Đoàn xã Sơn Hà");
    assert.equal((await db.member.findUniqueOrThrow({ where: { id: a.m.id } })).status, "TRANSFERRED");
    assert.equal((await db.transferRequest.findUniqueOrThrow({ where: { id: sent.request.id } })).reviewedById, admin.id);
    // Duyệt lại cùng yêu cầu: bị bỏ qua, không đổi gì
    const again = await approveTransfers([sent.request.id], admin.id);
    assert.deepEqual(again.skipped, [{ requestId: sent.request.id, reason: "handled" }]);
    assert.equal(again.approved.length, 0);
    // Đã chuyển rồi thì không gửi nữa
    await assert.rejects(() => submitTransfer(a.m.id, "Nơi khác"), (e) => key(e) === "xfer.err.notActive");

    // Duyệt tất cả: đúng danh sách được truyền; yêu cầu mới đến sau không bị kéo theo; người không còn đủ điều kiện bị bỏ qua
    const visible = (await pendingTransfers()).filter((r) => r.member.code.endsWith(sfx));
    const visibleIds = visible.map((r) => r.id);
    assert.equal(visibleIds.length, 3); // b, c (lần 2), d (gửi lại)
    const late = await mkMember("late");
    const lateReq = (await submitTransfer(late.m.id, "Đoàn muộn")).request;
    await db.user.update({ where: { id: c.u.id }, data: { role: "SECRETARY" } }); // c vừa được giao chức vụ
    const all = await approveTransfers(visibleIds, admin.id);
    assert.equal(all.approved.length, 2);
    assert.deepEqual(all.skipped.map((s) => s.reason), ["ineligible"]);
    assert.equal((await db.member.findUniqueOrThrow({ where: { id: b.m.id } })).status, "TRANSFERRED");
    assert.equal((await db.member.findUniqueOrThrow({ where: { id: c.m.id } })).status, "ACTIVE");
    assert.equal((await db.transferRequest.findUniqueOrThrow({ where: { id: lateReq.id } })).status, "PENDING", "yêu cầu đến sau vẫn chờ");
    // "all" không truyền danh sách thì duyệt mọi yêu cầu đang chờ của DB kiểm thử
    const rest = await approveTransfers([lateReq.id], admin.id);
    assert.equal(rest.approved.length, 1);
  } finally {
    const memberIds = (await db.member.findMany({ where: { code: { endsWith: sfx } }, select: { id: true } })).map((m) => m.id);
    await db.transferRequest.deleteMany({ where: { memberId: { in: memberIds } } });
    await db.member.deleteMany({ where: { id: { in: memberIds } } });
    await db.user.deleteMany({ where: { username: { endsWith: sfx } } });
    await db.class.deleteMany({ where: { departmentId: dept.id } });
    await db.department.delete({ where: { id: dept.id } });
  }
});
