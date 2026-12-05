/**
 * Dữ liệu MẪU cho dashboard (điểm, chuyên cần, thời khóa biểu, lịch thi, thư viện, thi đua), gắn vào lớp và học sinh THẬT.
 *
 *   npx tsx scripts/demo-data.ts status                 đếm dòng mẫu đang có
 *   npx tsx scripts/demo-data.ts seed  [--apply]        thêm dữ liệu mẫu (mặc định chạy thử rồi HỦY, chưa ghi gì)
 *   npx tsx scripts/demo-data.ts clean [--apply]        xóa SẠCH dữ liệu mẫu (mặc định chạy thử rồi HỦY)
 *
 * An toàn:
 *  - Mọi dòng tạo ra có id bắt đầu bằng "demo_"; `clean` chỉ xóa theo tiền tố đó, không đụng dữ liệu thật.
 *  - CHỈ ghi vào schema "edu". Tắt cơ chế đồng bộ (app.syncing) trong transaction và kiểm tra bằng thống kê của
 *    chính transaction rằng KHÔNG có dòng nào ở schema "public" (Cổng Đoàn) bị thêm/sửa/xóa; có thì hủy toàn bộ.
 *  - Một transaction duy nhất: lỗi ở đâu thì hoàn tác hết.
 *  - Học kỳ được bật "khóa xem điểm" để học sinh/phụ huynh không thấy điểm mẫu; `clean` gỡ lại (chỉ khi do script này bật).
 *  - DB không phải localhost chỉ chạy khi đặt DEMO_ALLOW_REMOTE=1 (dùng DIRECT_URL, không dùng pooler).
 */
import { PrismaClient, Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";

const [, , cmd = "", ...flags] = process.argv;
const APPLY = flags.includes("--apply");
const url = process.env.DATABASE_URL ?? "";
const host = (() => { try { return new URL(url.replace(/^postgres(ql)?:/, "http:")).hostname; } catch { return ""; } })();
const LOCAL = ["localhost", "127.0.0.1", "::1"].includes(host);
if (!["status", "seed", "clean"].includes(cmd)) { console.error("Dùng: status | seed | clean [--apply]"); process.exit(1); }
if (!LOCAL && process.env.DEMO_ALLOW_REMOTE !== "1") { console.error(`Từ chối: DB "${host}" không phải localhost. Đặt DEMO_ALLOW_REMOTE=1 nếu thật sự muốn chạy.`); process.exit(1); }
if (/pgbouncer=true/.test(url)) { console.error("Dùng kết nối trực tiếp (DIRECT_URL), không dùng pooler."); process.exit(1); }

const prisma = new PrismaClient();
type Tx = Prisma.TransactionClient;
class Rollback extends Error {}
const P = "demo_";
const id = () => P + randomBytes(10).toString("hex");
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clamp = (v: number, lo = 0, hi = 10) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const DAY = 86_400_000;

const SUBJECTS = ["Toán", "Ngữ văn", "Tiếng Anh", "Vật lý", "Hóa học", "Sinh học", "Lịch sử", "Địa lý"].map((n) => `${n} [Demo]`);
const BIAS = [-0.2, 0.1, -0.1, -0.5, -0.3, 0.2, 0.3, 0.4];

/** Các bảng có thể chứa dòng mẫu, theo thứ tự XÓA (con trước, cha sau). */
const TABLES: { name: string; where: string }[] = [
  { name: "ExamInvigilation", where: `"examRoomId" LIKE 'demo\\_%'` },
  { name: "ExamSeat", where: `id LIKE 'demo\\_%'` },
  { name: "ExamRoom", where: `id LIKE 'demo\\_%'` },
  { name: "ExamPaper", where: `id LIKE 'demo\\_%'` },
  { name: "ExamEvent", where: `id LIKE 'demo\\_%'` },
  { name: "LibraryLoanItem", where: `id LIKE 'demo\\_%'` },
  { name: "LibraryLoan", where: `id LIKE 'demo\\_%'` },
  { name: "LibraryBookCopy", where: `id LIKE 'demo\\_%'` },
  { name: "LibraryBookTitle", where: `id LIKE 'demo\\_%'` },
  { name: "ClassPeriodAbsence", where: `id LIKE 'demo\\_%'` },
  { name: "ClassPeriodLog", where: `id LIKE 'demo\\_%'` },
  { name: "TimetableSlot", where: `id LIKE 'demo\\_%'` },
  { name: "TimetableVersion", where: `id LIKE 'demo\\_%'` },
  { name: "LessonPost", where: `id LIKE 'demo\\_%'` },
  { name: "ClassEmulationScore", where: `id LIKE 'demo\\_%'` },
  { name: "ScoreEntry", where: `id LIKE 'demo\\_%'` },
  { name: "SubjectTermAverage", where: `id LIKE 'demo\\_%'` },
  { name: "ClassSubjectAssignment", where: `id LIKE 'demo\\_%'` },
  { name: "ClassSubject", where: `"subjectId" LIKE 'demo\\_%'` },
  { name: "TeacherSubject", where: `"subjectId" LIKE 'demo\\_%'` },
  { name: "Subject", where: `id LIKE 'demo\\_%'` },
  { name: "Room", where: `id LIKE 'demo\\_%'` },
];

async function counts(tx: Tx) {
  const out: Record<string, number> = {};
  for (const t of TABLES) out[t.name] = Number((await tx.$queryRawUnsafe<{ c: bigint }[]>(`SELECT count(*) AS c FROM edu."${t.name}" WHERE ${t.where}`))[0].c);
  return out;
}

/** Thống kê ghi của CHÍNH transaction này: phải không có thao tác nào lên schema public (Cổng Đoàn). */
async function assertPublicUntouched(tx: Tx) {
  const rows = await tx.$queryRaw<{ t: string; i: bigint; u: bigint; d: bigint }[]>`
    SELECT relname AS t, n_tup_ins AS i, n_tup_upd AS u, n_tup_del AS d FROM pg_stat_xact_all_tables
    WHERE schemaname = 'public' AND (n_tup_ins > 0 OR n_tup_upd > 0 OR n_tup_del > 0)`;
  if (rows.length) throw new Error("DỪNG: có ghi vào schema public (Cổng Đoàn): " + rows.map((r) => `${r.t}(+${r.i}/~${r.u}/-${r.d})`).join(", "));
}

async function begin(tx: Tx) {
  await tx.$executeRaw`SELECT set_config('app.syncing', '1', true)`; // tắt đồng bộ sang Cổng Đoàn trong transaction này
}

async function seed(tx: Tx) {
  await begin(tx);
  const have = await tx.subject.count({ where: { id: { startsWith: P } } });
  if (have) throw new Error("Đã có dữ liệu mẫu. Chạy `clean --apply` trước khi seed lại.");
  const now = new Date();
  const year = await tx.academicYear.findFirst({ where: { startDate: { lte: now }, endDate: { gte: now } } });
  if (!year) throw new Error("Không có năm học đang diễn ra.");
  const term = await tx.academicTerm.findFirst({ where: { academicYearId: year.id, startDate: { lte: now }, endDate: { gte: now } } });
  if (!term) throw new Error("Không có học kỳ đang diễn ra.");
  const grades = await tx.gradeLevel.findMany({ orderBy: { sortOrder: "asc" } });
  const teachers = await tx.teacher.findMany({ where: { user: { isActive: true } }, orderBy: { code: "asc" }, take: 6, select: { id: true, fullName: true } });
  if (teachers.length < 3) throw new Error("Cần ít nhất 3 giáo viên.");

  // Mỗi khối lấy 2 lớp đầu theo tên (đủ để dashboard có số liệu mà lịch dạy của giáo viên không bị trùng giờ).
  const classes: { id: string; className: string; gradeId: string; students: { id: string; fullName: string; code: string | null }[] }[] = [];
  for (const g of grades) {
    const cs = await tx.schoolClass.findMany({ where: { academicYearId: year.id, gradeLevelId: g.id }, orderBy: { className: "asc" }, take: 2, select: { id: true, className: true, enrollments: { where: { academicYearId: year.id }, select: { student: { select: { id: true, fullName: true, code: true } } } } } });
    for (const c of cs) if (c.enrollments.length >= 5) classes.push({ id: c.id, className: c.className, gradeId: g.id, students: c.enrollments.map((e) => e.student) });
  }
  if (!classes.length) throw new Error("Không tìm thấy lớp có học sinh.");

  // Môn, phòng
  const subjects = SUBJECTS.map((n) => ({ id: id(), name: n }));
  await tx.subject.createMany({ data: subjects.map((s) => ({ id: s.id, subjectName: s.name, defaultPeriodsPerWeek: 3 })) });
  await tx.teacherSubject.createMany({ data: subjects.map((s, i) => ({ teacherId: teachers[i % teachers.length].id, subjectId: s.id })), skipDuplicates: true });
  const rooms = classes.map((c) => ({ id: id(), classId: c.id, name: `Demo P${c.className}` }));
  await tx.room.createMany({ data: rooms.map((r) => ({ id: r.id, roomName: r.name, roomType: "THUONG", capacity: 45 })) });

  // Phân công + thời khóa biểu
  const version = await tx.timetableVersion.create({ data: { id: id(), academicTermId: term.id, startsOn: new Date(term.startDate.getTime() - DAY), settings: { demo: true } } });
  const asg = new Map<string, { id: string; subjectIdx: number }>(); // `${classId}:${subjectIdx}`
  const asgRows: Prisma.ClassSubjectAssignmentCreateManyInput[] = [];
  for (const c of classes) subjects.forEach((s, i) => { const a = { id: id(), subjectIdx: i }; asg.set(`${c.id}:${i}`, a); asgRows.push({ id: a.id, schoolClassId: c.id, subjectId: s.id, teacherId: teachers[i % teachers.length].id, academicTermId: term.id }); });
  await tx.classSubject.createMany({ data: classes.flatMap((c) => subjects.map((s) => ({ schoolClassId: c.id, subjectId: s.id }))), skipDuplicates: true });
  await tx.classSubjectAssignment.createMany({ data: asgRows });

  const rand = rng(20261205);
  const busy = new Set<string>(); // giáo viên đã có tiết ở ô (thứ,tiết)
  const slotRows: Prisma.TimetableSlotCreateManyInput[] = [];
  const slotsOf: { slotId: string; classId: string; day: number; period: number }[] = [];
  const asgSubject = new Map<string, number>(); // slotId → chỉ số môn
  for (const c of classes) {
    const room = rooms.find((r) => r.classId === c.id)!;
    const used = new Map<number, number>(); // số tiết đã xếp mỗi môn
    for (let day = 2; day <= 6; day++) for (let period = 1; period <= 5; period++) {
      const order = subjects.map((_, i) => i).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0) || rand() - 0.5);
      const pick = order.find((i) => !busy.has(`${teachers[i % teachers.length].id}:${day}:${period}`) && (used.get(i) ?? 0) < 4);
      if (pick === undefined) continue;
      busy.add(`${teachers[pick % teachers.length].id}:${day}:${period}`);
      used.set(pick, (used.get(pick) ?? 0) + 1);
      const slotId = id();
      slotRows.push({ id: slotId, versionId: version.id, schoolClassId: c.id, assignmentId: asg.get(`${c.id}:${pick}`)!.id, roomId: room.id, academicTermId: term.id, dayOfWeek: day, periodNo: period });
      slotsOf.push({ slotId, classId: c.id, day, period });
      asgSubject.set(slotId, pick);
    }
  }
  await tx.timetableSlot.createMany({ data: slotRows });

  // Điểm
  const entries: Prisma.ScoreEntryCreateManyInput[] = [];
  const avgs: Prisma.SubjectTermAverageCreateManyInput[] = [];
  for (const c of classes) for (const st of c.students) {
    const h = rng(hash(st.id));
    const ability = h() < 0.06 ? 4.2 + h() * 0.6 : clamp(6.9 + (h() + h() + h() - 1.5) * 2.2, 3.5, 9.6);
    subjects.forEach((_, i) => {
      const a = asg.get(`${c.id}:${i}`)!;
      const val = () => r1(clamp(ability + BIAS[i] + (h() - 0.5) * 2.2));
      const tx3 = [val(), val(), val()], gk = val(), ck = val();
      for (const v of tx3) entries.push({ id: id(), studentId: st.id, assignmentId: a.id, academicTermId: term.id, scoreType: "THUONG_XUYEN", value: v });
      entries.push({ id: id(), studentId: st.id, assignmentId: a.id, academicTermId: term.id, scoreType: "GIUA_KY", value: gk });
      entries.push({ id: id(), studentId: st.id, assignmentId: a.id, academicTermId: term.id, scoreType: "CUOI_KY", value: ck });
      avgs.push({ id: id(), studentId: st.id, assignmentId: a.id, academicTermId: term.id, averageValue: Math.round(((tx3[0] + tx3[1] + tx3[2]) + 2 * gk + 3 * ck) / 8 * 100) / 100 });
    });
  }
  for (let i = 0; i < entries.length; i += 4000) await tx.scoreEntry.createMany({ data: entries.slice(i, i + 4000) });
  await tx.subjectTermAverage.createMany({ data: avgs });

  // Chuyên cần và nề nếp: 28 ngày gần nhất
  const logs: Prisma.ClassPeriodLogCreateManyInput[] = [];
  const abs: Prisma.ClassPeriodAbsenceCreateManyInput[] = [];
  const RATING = ["TOT", "TOT", "KHA", "KHA", "KHA", "TB", "YEU"];
  for (let back = 0; back < 28; back++) {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - back));
    const dow = d.getUTCDay() === 0 ? 8 : d.getUTCDay() + 1;
    if (dow > 7 || d > now) continue;
    for (const s of slotsOf.filter((x) => x.day === dow)) {
      const cls = classes.find((c) => c.id === s.classId)!;
      const k = rand() < 0.4 ? 0 : 1 + Math.floor(rand() * 3);
      const picked = [...new Set(Array.from({ length: k }, () => cls.students[Math.floor(rand() * cls.students.length)].id))];
      if (back > 0 && rand() < 0.12) continue; // một số tiết (các ngày đã qua) chưa ghi sổ, để thấy được cảnh báo
      const logId = id();
      const sub = subjects[asgSubject.get(s.slotId) ?? 0].name.replace(" [Demo]", "");
      logs.push({ id: logId, timetableSlotId: s.slotId, schoolClassId: s.classId, logDate: d, attendanceAbsentCount: picked.length, conductRating: RATING[Math.floor(rand() * RATING.length)], lessonTitle: `${sub}: bài ${1 + Math.floor(rand() * 20)}`, note: rand() < 0.15 ? "Học sinh tích cực, cần ôn thêm phần bài tập." : null });
      for (const sid of picked) abs.push({ id: id(), logId, studentId: sid, excused: rand() < 0.55 });
    }
  }
  await tx.classPeriodLog.createMany({ data: logs });
  await tx.classPeriodAbsence.createMany({ data: abs });

  // Bài đăng, thi đua lớp
  await tx.lessonPost.createMany({ data: classes.flatMap((c) => subjects.slice(0, 4).map((s, i) => ({ id: id(), assignmentId: asg.get(`${c.id}:${i}`)!.id, title: `[Demo] Bài giảng ${s.name.replace(" [Demo]", "")} tuần ${1 + i}`, content: "Nội dung mẫu cho dashboard.", createdAt: new Date(now.getTime() - (i * 3 + 1) * DAY) }))) });
  const emu: Prisma.ClassEmulationScoreCreateManyInput[] = [];
  for (let w = 1; w <= 4; w++) {
    const scored = classes.map((c) => ({ c, score: Math.round((70 + rand() * 25) * 10) / 10 })).sort((a, b) => b.score - a.score);
    scored.forEach((x, i) => emu.push({ id: id(), schoolClassId: x.c.id, academicTermId: term.id, periodLabel: `[Demo] Tuần ${w}`, totalScore: x.score, rank: i + 1 }));
  }
  await tx.classEmulationScore.createMany({ data: emu });

  // Kỳ thi sắp tới (đã công bố, CHƯA xếp chỗ ngồi cho học sinh nào nên học sinh không thấy)
  const g10 = grades[0];
  const ev = await tx.examEvent.create({ data: { id: id(), title: "[Demo] Kiểm tra cuối học kỳ 1", category: "Cuối kỳ", academicTermId: term.id, gradeLevelId: g10.id, status: "PUBLISHED", publishedAt: now, createdBy: "demo-data", notes: "Dữ liệu mẫu để thử dashboard." } });
  for (let i = 0; i < 3; i++) {
    const starts = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 3 + i, 1, 0));
    const paper = await tx.examPaper.create({ data: { id: id(), eventId: ev.id, subjectId: subjects[i].id, grouping: "ALPHABET", roomCount: 2, maxPerRoom: 24, startsAt: starts, endsAt: new Date(starts.getTime() + 90 * 60_000) } });
    for (let r = 0; r < 2; r++) {
      const room = await tx.examRoom.create({ data: { id: id(), paperId: paper.id, groupKey: `P${r + 1}`, label: `Phòng ${r + 1}` } });
      const need = i === 0 && r === 1 ? 1 : 2;
      for (let t = 0; t < need; t++) await tx.examInvigilation.create({ data: { examRoomId: room.id, teacherId: teachers[(i + r + t) % teachers.length].id, position: t + 1 } });
    }
  }

  // Thư viện: sách mẫu, vài phiếu mượn (ghi chú [DEMO])
  const titles = ["Truyện Kiều", "Dế Mèn phiêu lưu ký", "Toán học vui", "Lược sử thời gian", "Số đỏ", "Tuổi thơ dữ dội", "Vật lý quanh ta", "Lịch sử Việt Nam"].map((t, i) => ({ id: id(), title: `[Demo] ${t}`, code: `DEMO-${i + 1}` }));
  await tx.libraryBookTitle.createMany({ data: titles.map((t) => ({ id: t.id, code: t.code, title: t.title, author: "Tác giả mẫu", category: "Mẫu", totalCopies: 3 })) });
  const copies = titles.flatMap((t) => [1, 2, 3].map((n) => ({ id: id(), titleId: t.id, code: `${t.code}-${n}` })));
  await tx.libraryBookCopy.createMany({ data: copies.map((c) => ({ id: c.id, bookTitleId: c.titleId, copyCode: c.code, status: "AVAILABLE" })) });
  const pool = classes.flatMap((c) => c.students);
  const loanPlan: { off: number; due: number; ret?: number }[] = [{ off: -40, due: -26, ret: -30 }, { off: -35, due: -21, ret: -22 }, { off: -30, due: -16 }, { off: -20, due: -6 }, { off: -9, due: 5 }, { off: -4, due: 10 }, { off: -2, due: 12 }, { off: -1, due: 13 }];
  for (const [i, p] of loanPlan.entries()) {
    const st = pool[Math.floor(rand() * pool.length)];
    const copy = copies[i * 2];
    const lid = id();
    const returned = p.ret !== undefined;
    await tx.libraryLoan.create({ data: { id: lid, loanCode: `DEMO-PM-${i + 1}`, bookCopyId: copy.id, studentId: st.id, borrowedDate: new Date(now.getTime() + p.off * DAY), dueDate: new Date(now.getTime() + p.due * DAY), returnedDate: returned ? new Date(now.getTime() + p.ret! * DAY) : null, status: returned ? "RETURNED" : p.due < 0 ? "OVERDUE" : "BORROWED", note: "[DEMO] dữ liệu mẫu" } });
    await tx.libraryLoanItem.create({ data: { id: id(), loanId: lid, bookCopyId: copy.id, status: returned ? "RETURNED" : "BORROWED", returnedDate: returned ? new Date(now.getTime() + p.ret! * DAY) : null } });
    if (!returned) await tx.libraryBookCopy.update({ where: { id: copy.id }, data: { status: "BORROWED" } });
  }

  // Ẩn điểm mẫu khỏi học sinh/phụ huynh (khóa xem điểm có sẵn của học kỳ). Chỉ bật nếu đang tắt; `clean` chỉ gỡ khi do script này bật.
  if (!term.gradesHidden) {
    await tx.academicTerm.update({ where: { id: term.id }, data: { gradesHidden: true, gradesHiddenAt: now, gradesHiddenBy: "demo-data", gradesHiddenNote: "Dữ liệu mẫu để thử dashboard. Tự gỡ khi xóa dữ liệu mẫu." } });
  }
  console.log(`Năm ${year.yearName} · ${term.termName} · ${classes.length} lớp (${classes.map((c) => c.className).join(", ")}) · ${pool.length} học sinh · ${teachers.length} giáo viên thật dùng để phân công`);
}

async function clean(tx: Tx) {
  await begin(tx);
  const before = await counts(tx);
  for (const t of TABLES) await tx.$executeRawUnsafe(`DELETE FROM edu."${t.name}" WHERE ${t.where}`);
  const released = await tx.academicTerm.updateMany({ where: { gradesHiddenBy: "demo-data" }, data: { gradesHidden: false, gradesHiddenAt: null, gradesHiddenBy: null, gradesHiddenNote: null } });
  console.log("Đã gỡ khóa xem điểm do dữ liệu mẫu:", released.count, "học kỳ");
  const left = await counts(tx);
  const rest = Object.entries(left).filter(([, n]) => n > 0);
  if (rest.length) throw new Error("Còn dòng mẫu chưa xóa: " + JSON.stringify(rest));
  return before;
}

async function main() {
  if (cmd === "status") { console.log(await prisma.$transaction(counts)); return; }
  try {
    await prisma.$transaction(async (tx) => {
      let before: Record<string, number> | undefined;
      if (cmd === "seed") await seed(tx); else before = await clean(tx);
      await assertPublicUntouched(tx);
      const after = await counts(tx);
      console.log(cmd === "seed" ? "Dòng mẫu sau khi thêm:" : "Dòng mẫu đã xóa:", cmd === "seed" ? after : before);
      if (!APPLY) throw new Rollback();
    }, { timeout: 280_000, maxWait: 30_000 });
    console.log(`✔ ${cmd} --apply: ĐÃ GHI.`);
  } catch (e) {
    if (e instanceof Rollback) console.log(`✔ Chạy thử ${cmd} thành công và đã HỦY (chưa ghi gì). Thêm --apply để ghi thật.`);
    else { console.error("✖", (e as Error).message); process.exitCode = 1; }
  } finally { await prisma.$disconnect(); }
}
main();
