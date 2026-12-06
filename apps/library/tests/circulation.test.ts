import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { checkin, checkout, closeInventory, linkStudent, placeHold, renew, scanInventory, startInventory } from "../src/lib/circulation";
import { pool, rows } from "../src/lib/db";

test("circulation preserves copy, hold, renewal and inventory invariants", { skip: process.env.RUN_LIBRARY_DATABASE_TESTS !== "1" }, async () => {
  const [target] = await rows<{ name: string; isLocal: boolean }>(`SELECT current_database() name,
    (inet_server_addr() IS NULL OR inet_server_addr() IN ('127.0.0.1','::1')) AS "isLocal"`);
  assert.ok(target.isLocal && /^edu_(directory_local_library|library_standalone)_qa_\d+$/.test(target.name));
  const fixture = randomUUID();
  const actor = "test:" + fixture;
  const title = fixture + "-title", copy1 = fixture + "-1", copy2 = fixture + "-2";
  const first = fixture + "-A", second = fixture + "-B";
  let enrolledBorrower: string | undefined;
  let enrolledLoan: { id: string; loanCode: string } | undefined;
  try {
    await rows('INSERT INTO library."LibraryBookTitle"(id,title) VALUES ($1,$2)', [title, "Sách thử nghiệm"]);
    await rows(`INSERT INTO library."LibraryBookCopy"(id,"bookTitleId","copyCode") VALUES ($1,$3,$1),($2,$3,$2)`, [copy1, copy2, title]);
    await rows(`INSERT INTO library."Borrower"(id,"fullName","cardCode",kind) VALUES ($1,'Bạn đọc A',$1,'GUEST'),($2,'Bạn đọc B',$2,'GUEST')`, [first, second]);
    await placeHold(first, title, actor);
    await assert.rejects(() => checkout({ borrowerId: second, barcodes: [copy1, copy2] }, actor), /đặt trước/);
    const loan = await checkout({ borrowerId: first, barcodes: [copy1, copy2] }, actor);
    assert.match(loan.loanCode, /^PM-\d{8}-L\d+$/);
    await assert.rejects(() => checkout({ borrowerId: second, barcodes: [copy1] }, actor), /chưa sẵn sàng/);
    await placeHold(second, title, actor);
    await assert.rejects(() => renew(loan.id, actor), /đặt trước/);
    assert.equal(await checkin({ barcode: copy1, disposition: "DAMAGED" }, actor), 1);
    const [partial] = await rows('SELECT status FROM library."LibraryLoan" WHERE id=$1', [loan.id]);
    assert.equal(partial.status, "PARTIALLY_RETURNED");
    assert.equal(await checkin({ loanId: loan.id, disposition: "AVAILABLE" }, actor), 1);
    const next = await checkout({ borrowerId: second, barcodes: [copy2] }, actor);
    await renew(next.id, actor);
    await assert.rejects(() => renew(next.id, actor), /hết lượt/);
    const [renewed] = await rows('SELECT "renewalCount" FROM library."LibraryLoan" WHERE id=$1', [next.id]);
    assert.equal(renewed.renewalCount, 1);
    await checkin({ loanId: next.id, disposition: "AVAILABLE" }, actor);
    await startInventory(fixture, actor);
    const [inventory] = await rows('SELECT id FROM library."Inventory" WHERE label=$1', [fixture]);
    await scanInventory(inventory.id, copy1, actor);
    await scanInventory(inventory.id, copy1, actor);
    await closeInventory(inventory.id, actor);
    await assert.rejects(() => scanInventory(inventory.id, copy2, actor), /đã đóng/);
    const seen = await rows(`SELECT 1 FROM library."InventoryItem" WHERE "inventoryId"=$1 AND "seenAt" IS NOT NULL`, [inventory.id]);
    assert.equal(seen.length, 1);

    const [student] = await rows<{ id: string; className: string }>(`SELECT d.id,d."className" FROM library."DirectoryStudent" d
      WHERE d.active AND d."className" IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM library."Borrower" b WHERE b."studentId"=d.id) LIMIT 1`);
    if (target.name.startsWith("edu_directory_")) {
      assert.ok(student);
      enrolledBorrower = await linkStudent(student.id);
      assert.equal(await linkStudent(student.id), enrolledBorrower);
      const [linked] = await rows('SELECT "className" FROM library."BorrowerView" WHERE id=$1', [enrolledBorrower]);
      assert.equal(linked.className, student.className);
      enrolledLoan = await checkout({ borrowerId: enrolledBorrower, barcodes: [copy2] }, actor);
      const [legacy] = await rows('SELECT "studentId" FROM edu."LibraryLoan" WHERE id=$1', [enrolledLoan.id]);
      assert.equal(legacy.studentId, student.id);
      const notices = await rows('SELECT id FROM edu."Notification" WHERE title=$1 AND content LIKE $2', ["Phiếu mượn sách thư viện", enrolledLoan.loanCode + "%"]);
      assert.equal(notices.length, 1);
    }
  } finally {
    if (enrolledLoan) await rows('DELETE FROM edu."Notification" WHERE title=$1 AND content LIKE $2', ["Phiếu mượn sách thư viện", enrolledLoan.loanCode + "%"]);
    const fixtures = [first, second, ...(enrolledBorrower ? [enrolledBorrower] : [])];
    await rows('DELETE FROM library."Inventory" WHERE label=$1', [fixture]);
    await rows('DELETE FROM library."Hold" WHERE "bookTitleId"=$1', [title]);
    await rows('DELETE FROM library."LibraryLoan" WHERE "borrowerId" = ANY($1::text[])', [fixtures]);
    await rows('DELETE FROM library."LibraryBookTitle" WHERE id=$1', [title]);
    await rows('DELETE FROM library."Borrower" WHERE id = ANY($1::text[])', [fixtures]);
    await rows('DELETE FROM library."Activity" WHERE actor=$1', [actor]);
    await pool.end();
  }
});
