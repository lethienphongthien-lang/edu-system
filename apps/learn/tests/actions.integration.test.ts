// Chạy thật trên DB dùng chung (schema learn). Bật bằng RUN_LEARN_DATABASE_TESTS=1.
// Dữ liệu thử dùng email *@example.invalid và được xoá khi kết thúc.
import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const enabled = process.env.RUN_LEARN_DATABASE_TESTS === "1";
const jar = new Map<string, string>();
class Redirect extends Error { constructor(public to: string) { super(`redirect:${to}`); } }

mock.module("next/headers", { namedExports: {
  cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }),
  headers: async () => new Headers({ host: "localhost:3010" }),
} });
mock.module("next/navigation", { namedExports: { redirect: (to: string) => { throw new Redirect(to); }, notFound: () => { throw new Error("notFound"); } } });
mock.module("next/cache", { namedExports: { revalidatePath: () => {} } });

const T = "learn-itest-" + crypto.randomBytes(3).toString("hex");
const email = (n: string) => `${T}-${n}@example.invalid`;
const redirectOf = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { if (e instanceof Redirect) return e.to; throw e; } return null; };
const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };

let Exam: typeof import("../src/actions/exam.ts"), Writing: typeof import("../src/actions/writing.ts");

let A: typeof import("../src/actions/auth.ts"), Tch: typeof import("../src/actions/teacher.ts"), St: typeof import("../src/actions/student.ts"),
  Bill: typeof import("../src/actions/billing.ts"), db: typeof import("../src/lib/db.ts"), Ord: typeof import("../src/lib/orders.ts"), Au: typeof import("../src/lib/auth.ts");

before(async () => {
  if (!enabled) return;
  [A, Tch, St, Bill, db, Ord, Au, Exam, Writing] = await Promise.all([import("../src/actions/auth.ts"), import("../src/actions/teacher.ts"), import("../src/actions/student.ts"), import("../src/actions/billing.ts"), import("../src/lib/db.ts"), import("../src/lib/orders.ts"), import("../src/lib/auth.ts"), import("../src/actions/exam.ts"), import("../src/actions/writing.ts")]);
});
after(async () => {
  if (!enabled) return;
  await db.rows("DELETE FROM learn.teacher WHERE email LIKE $1", [`${T}-%`]);
  await db.pool.end();
});

test("luồng giáo viên → lớp → học sinh → chấm điểm → thanh toán", { skip: !enabled }, async () => {
  // đăng ký
  assert.equal(await redirectOf(() => A.registerTeacher(undefined, form({ name: "GV", email: email("a"), password: "mat-khau-123" }))), "/gv");
  assert.match((await A.registerTeacher(undefined, form({ name: "GV", email: email("a"), password: "mat-khau-123" })))!.error!, /đã được đăng ký/);
  assert.match((await A.registerTeacher(undefined, form({ name: "GV", email: email("b"), password: "123" })))!.error!, /Mật khẩu/);
  const me = await Au.getViewer();
  assert.equal(me?.kind, "teacher");

  // tạo môn từ mẫu Tiếng Anh: nội dung và phòng thi được sao chép, id mô-đun trong exam được ánh xạ lại
  const to = await redirectOf(() => Tch.createSubject(undefined, form({ name: "Tiếng Anh test", template: "tieng-anh" })));
  assert.match(to!, /^\/gv\/mon\/[0-9a-f-]{36}\?ok=tao-mon$/);
  const subjectId = to!.split("?")[0].split("/").pop()!;
  const mods = await db.rows<{ id: string; kind: string }>("SELECT id, kind FROM learn.module WHERE subject_id=$1 ORDER BY position", [subjectId]);
  assert.equal(mods.length, 7);
  const [{ exam }] = await db.rows<{ exam: { modules: string[] } }>("SELECT exam FROM learn.subject WHERE id=$1", [subjectId]);
  assert.equal(exam.modules.length, 2);
  assert.ok(exam.modules.every((id) => mods.some((m) => m.id === id && m.kind === "quiz")));
  // gói miễn phí: môn thứ 2 bị chặn
  assert.match((await Tch.createSubject(undefined, form({ name: "Môn 2", template: "blank" })))!.error!, /tối đa 1 môn/);
  assert.match((await Tch.createSubject(undefined, form({ name: " ", template: "blank" })))!.error!, /tên môn/);

  // nội dung theo từng mục: thêm, sửa, lỗi không ghi đè, xoá, đổi thứ tự
  const quiz = mods.find((m) => m.kind === "quiz")!;
  const nq = (q: string, answer = 1) => ({ q, options: ["a", "b"], answer, explain: "" });
  const n0 = (await db.rows<{ content: unknown[] }>("SELECT content FROM learn.module WHERE id=$1", [quiz.id]))[0].content.length;
  assert.deepEqual(await Tch.addItem(subjectId, quiz.id, { title: "Đề mới", questions: [nq("2+2?"), nq("1+1?")] }), { ok: true });
  const read = async () => (await db.rows<{ content: { id: string; title: string; questions: unknown[] }[] }>("SELECT content FROM learn.module WHERE id=$1", [quiz.id]))[0].content;
  let content = await read();
  assert.equal(content.length, n0 + 1);
  const item = content[content.length - 1];
  assert.equal(item.title, "Đề mới");
  assert.equal((await Tch.addItem(subjectId, quiz.id, { title: "Hỏng", questions: [] })).ok, false);
  assert.equal((await Tch.saveItem(subjectId, quiz.id, item.id, { title: "Đề sửa", questions: [nq("x", 9)] })).ok, false);
  assert.equal((await read()).find((x) => x.id === item.id)!.title, "Đề mới", "nội dung lỗi không được ghi đè");
  assert.deepEqual(await Tch.saveItem(subjectId, quiz.id, item.id, { title: "Đề sửa", questions: [nq("x")] }), { ok: true });
  content = await read();
  assert.equal(content.find((x) => x.id === item.id)!.title, "Đề sửa");
  assert.equal(content.length, n0 + 1, "sửa không đổi số lượng và giữ id");
  await Tch.moveItemAction(subjectId, quiz.id, item.id, -1);
  assert.equal((await read())[content.length - 2].id, item.id);
  await assert.rejects(() => Tch.deleteItem(subjectId, quiz.id, item.id), /redirect:.*ok=xoa-muc/);
  assert.equal((await read()).length, n0);
  // nhập thẻ hàng loạt
  const cards = mods.find((m) => m.kind === "flashcards")!;
  const imp = await redirectOf(() => Tch.importCards(subjectId, cards.id, undefined, form({ text: "a | b\nthiếu\nc | d | gợi ý" })));
  assert.match(imp!, /ok=nhap-the&n=2&bo=1/);
  assert.match((await Tch.importCards(subjectId, quiz.id, undefined, form({ text: "a | b" })))!.error!, /không phải flashcard/);
  assert.match((await Tch.importCards(subjectId, cards.id, undefined, form({ text: "chỉ một cột" })))!.error!, /dòng hợp lệ/);
  // sửa thông tin mô-đun
  assert.deepEqual(await Tch.updateModuleMeta(subjectId, quiz.id, { title: "Toán", desc: "mô tả" }), { ok: true });
  assert.equal((await Tch.updateModuleMeta(subjectId, quiz.id, { title: " ", desc: "" })).ok, false);
  // tạo mô-đun mới qua form
  assert.match((await Tch.createModule(subjectId, undefined, form({ kind: "x", title: "T" })))!.error!, /loại/);
  const nm = await redirectOf(() => Tch.createModule(subjectId, undefined, form({ kind: "writing", title: "Viết thêm" })));
  assert.match(nm!, /ok=tao-mo-dun/);
  // học sinh sau này sẽ làm bài này: đặt lại nội dung tối thiểu chắc chắn hợp lệ
  const good = [{ id: "s1", title: "Đề 1", questions: [{ id: "q1", q: "2+2?", options: ["3", "4"], answer: 1, explain: "" }, { id: "q2", q: "1+1?", options: ["1", "2"], answer: 1, explain: "" }] }];
  await db.rows("UPDATE learn.module SET content=$2 WHERE id=$1", [quiz.id, JSON.stringify(good)]);

  // lớp + học sinh có tài khoản
  const classTo = await redirectOf(() => Tch.createClass(undefined, form({ name: "Lớp thử", subject: subjectId })));
  assert.match(classTo!, /^\/gv\/lop\/[0-9a-f-]{36}\/moi\?ok=tao-lop$/);
  const classId = classTo!.split("/")[3];
  const [{ join_code: code }] = await db.rows<{ join_code: string }>("SELECT join_code FROM learn.class WHERE id=$1", [classId]);
  assert.match((await Tch.createClass(undefined, form({ name: "Lớp 2", subject: subjectId })))!.error!, /tối đa 1 lớp/);
  assert.match((await Tch.createClass(undefined, form({ name: "", subject: subjectId })))!.error!, /tên lớp/);
  assert.deepEqual(await Tch.updateClass(classId, "Lớp đổi tên"), { ok: true });
  assert.equal((await Tch.updateClass(classId, " ")).ok, false);
  const added = await Tch.addStudents(classId, "Nguyễn Văn An\nNguyễn Văn An\nTrần Thị Bình");
  assert.ok(added.ok);
  const creds = (added as { created: { username: string; password: string }[] }).created;
  assert.equal(new Set(creds.map((c) => c.username)).size, 3, "tên đăng nhập không trùng");
  const [{ password_hash }] = await db.rows<{ password_hash: string }>("SELECT password_hash FROM learn.student WHERE username=$1", [creds[0].username]);
  assert.notEqual(password_hash, creds[0].password, "mật khẩu phải được băm");
  // vượt 30 học sinh
  const many = await Tch.addStudents(classId, Array.from({ length: 30 }, (_, i) => `HS ${i}`).join("\n"));
  assert.equal(many.ok, false);

  // học sinh đăng nhập
  jar.clear();
  assert.match((await A.loginStudent(undefined, form({ code, username: creds[0].username, password: "sai-roi" })))!.error!, /Sai/);
  assert.equal(await redirectOf(() => A.loginStudent(undefined, form({ code: code.toLowerCase(), username: creds[0].username, password: creds[0].password }))), "/hoc");
  const stu = await Au.getViewer();
  assert.equal(stu?.kind, "student");
  await assert.rejects(() => Tch.deleteSubject(subjectId), /redirect:\/dang-nhap|redirect:\/hoc/); // học sinh không phải giáo viên

  // Điểm luyện tập, bản xem lại và chống ghi trùng khi thử gửi lại.
  const retryKey = crypto.randomUUID();
  const practice = await St.submitQuiz(quiz.id, "s1", retryKey, { "0:0:0": 1, "0:0:1": 0 });
  assert.ok(practice.ok);
  assert.equal(practice.detail.score, 5);
  const samePractice = await St.submitQuiz(quiz.id, "s1", retryKey, { "0:0:0": 1, "0:0:1": 1 });
  assert.deepEqual(samePractice, practice);
  assert.equal((await St.submitQuiz("00000000-0000-0000-0000-000000000000", "s1", crypto.randomUUID(), {})).ok, false);

  // Lượt thi được chốt theo đề tại thời điểm mở, lưu câu trả lời và từ chối đáp án quá hạn.
  await db.rows("UPDATE learn.subject SET exam=$2::jsonb WHERE id=$1", [subjectId, JSON.stringify({ minutes: 1, modules: [quiz.id] })]);
  const started = await Exam.startExam();
  assert.ok(started.ok);
  assert.equal("answer" in started.session.parts[0].sets[0].questions[0], false);
  assert.equal((await Exam.saveExamChoice(started.session.id, "0:0:0", 1)).ok, true);
  const resumed = await Exam.startExam();
  assert.ok(resumed.ok);
  assert.equal(resumed.session.id, started.session.id);
  assert.equal(resumed.session.picked["0:0:0"], 1);
  await db.rows("UPDATE learn.module SET content='[]' WHERE id=$1", [quiz.id]);
  await db.rows("UPDATE learn.exam_session SET expires_at=clock_timestamp() - interval '1 second' WHERE id=$1", [started.session.id]);
  const expired = await Exam.saveExamChoice(started.session.id, "0:0:1", 1);
  assert.ok(expired.ok && expired.result);
  assert.equal(expired.result.detail.score, 5);
  const [finished, repeated] = await Promise.all([Exam.finishExam(started.session.id), Exam.finishExam(started.session.id)]);
  assert.ok(finished.ok && repeated.ok);
  assert.equal(finished.result.id, repeated.result.id);

  const scores = await db.rows<{ correct: number; total: number; score: string; mode: string }>(
    "SELECT correct,total,score,mode FROM learn.attempt WHERE student_id=$1", [stu!.id]);
  assert.deepEqual(scores.map((a) => [a.correct, a.total, Number(a.score), a.mode]).sort(),
    [[1, 2, 5, "exam"], [1, 2, 5, "quiz"]]);

  // Nộp bài viết một lần, bảo toàn bản nộp khi retry.
  const writing = mods.find((m) => m.kind === "writing")!;
  const task = [{ id: "w-test", title: "Bài viết thử", minWords: 3, minutes: 1, prompt: "Viết một câu", tips: [] }];
  await db.rows("UPDATE learn.module SET content=$2 WHERE id=$1", [writing.id, JSON.stringify(task)]);
  assert.equal((await Writing.submitWriting(writing.id, "w-test", "Ngắn")).ok, false);
  const submitted = await Writing.submitWriting(writing.id, "w-test", "Một bài viết đủ từ.");
  assert.ok(submitted.ok);
  assert.deepEqual(await Writing.submitWriting(writing.id, "w-test", "Một bài hoàn toàn khác."), submitted);

  // học sinh quét QR
  jar.clear();
  assert.match((await A.joinByQr(undefined, form({ code, name: "A" })))!.error!, /họ tên/);
  assert.equal(await redirectOf(() => A.joinByQr(undefined, form({ code, name: "Lê Văn Khách" }))), "/hoc");
  assert.match((await A.joinByQr(undefined, form({ code: "ZZZZZZ", name: "Lê Văn Khách" })))!.error!, /không tồn tại/);
  // đóng lớp
  jar.clear();
  await A.loginTeacher(undefined, form({ email: email("a"), password: "mat-khau-123" })).catch(() => {});
  await Tch.setJoinOpen(classId, false);
  assert.ok((await Writing.reviewWriting(classId, submitted.id, {}, form({ score: "100", feedback: "Quá điểm" }))).error);
  assert.deepEqual(await Writing.reviewWriting(classId, submitted.id, {}, form({ score: "8,5", feedback: "Viết rõ ý." })), { saved: true });
  assert.deepEqual((await db.rows("SELECT body, score, feedback FROM learn.writing_submission WHERE id=$1", [submitted.id]))[0],
    { body: "Một bài viết đủ từ.", score: "8.5", feedback: "Viết rõ ý." });
  const selected = form({ template: "toan", modules: "toan-van-dung" });
  assert.match((await redirectOf(() => Tch.importTemplateModules(subjectId, undefined, selected)))!, /ok=nhap-mau$/);
  await redirectOf(() => Tch.importTemplateModules(subjectId, undefined, selected));
  const imported = await db.rows<{ config: { visible: boolean } }>(
    "SELECT config FROM learn.module WHERE subject_id=$1 AND config->>'source'='toan:toan-van-dung'", [subjectId]);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].config.visible, false);
  jar.clear();
  assert.match((await A.joinByQr(undefined, form({ code, name: "Người Muộn" })))!.error!, /đóng/);
  // giáo viên khác không đụng được lớp của mình
  jar.clear();
  await redirectOf(() => A.registerTeacher(undefined, form({ name: "GV2", email: email("c"), password: "mat-khau-123" })));
  assert.equal((await Tch.addStudents(classId, "Kẻ Lạ")).ok, false);
  assert.ok((await Writing.reviewWriting(classId, submitted.id, {}, form({ score: "1", feedback: "Ngoài lớp" }))).error);
  assert.equal((await Tch.addItem(subjectId, quiz.id, { title: "hack", questions: [nq("x")] })).ok, false);
  assert.equal((await Tch.updateModuleMeta(subjectId, quiz.id, { title: "hack", desc: "" })).ok, false);
  assert.equal((await Tch.addStudents(classId, "Kẻ Lạ")).ok, false);
  await Tch.deleteClass(classId).catch(() => {});
  assert.equal((await db.rows("SELECT 1 FROM learn.class WHERE id=$1", [classId])).length, 1, "GV khác không xoá được lớp");

  // thanh toán: đơn → webhook/trả về → gia hạn, idempotent, thiếu tiền bị từ chối
  const teacherId = me!.id;
  const o = await Ord.createOrder(teacherId, 3);
  assert.equal(o.amount, 270_000);
  assert.deepEqual(await Ord.markOrderPaid(o.orderCode, 1000), { ok: false, reason: "amount" });
  assert.deepEqual(await Ord.markOrderPaid(o.orderCode, 270_000), { ok: true, already: false });
  assert.deepEqual(await Ord.markOrderPaid(o.orderCode, 270_000), { ok: true, already: true });
  assert.deepEqual(await Ord.markOrderPaid(123, 1), { ok: false, reason: "unknown" });
  const [t1] = await db.rows<{ plan_until: Date }>("SELECT plan_until FROM learn.teacher WHERE id=$1", [teacherId]);
  const days = (t1.plan_until.getTime() - Date.now()) / 86_400_000;
  assert.ok(days > 88 && days < 93, `Pro ~3 tháng, nhận ${days}`);
  const o2 = await Ord.createOrder(teacherId, 1);
  await Ord.markOrderPaid(o2.orderCode, 99_000);
  const [t2] = await db.rows<{ plan_until: Date }>("SELECT plan_until FROM learn.teacher WHERE id=$1", [teacherId]);
  assert.ok(t2.plan_until.getTime() > t1.plan_until.getTime() + 27 * 86_400_000, "gia hạn cộng dồn");
  // Pro: nay tạo được môn thứ 2
  assert.match((await redirectOf(() => Tch.createSubject(undefined, form({ name: "Môn 2", template: "blank" }))))!, /^\/gv\/mon\//);
  // chưa cấu hình payOS → báo lỗi cấu hình, không tạo đơn
  const before = (await db.rows("SELECT 1 FROM learn.orders WHERE teacher_id=$1", [teacherId])).length;
  assert.equal(await redirectOf(() => Bill.startCheckout(form({ months: "1" }))), "/gv/nang-cap?loi=cauhinh");
  assert.equal(await redirectOf(() => Bill.startCheckout(form({ months: "7" }))), "/gv/nang-cap?loi=1");
  assert.equal((await db.rows("SELECT 1 FROM learn.orders WHERE teacher_id=$1", [teacherId])).length, before);
});
