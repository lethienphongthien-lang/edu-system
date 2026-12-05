import "server-only";
import { db } from "@/lib/db";
import { schoolYearStart } from "@/lib/school-year";

export type JourneyType = "JOIN" | "ATTEND" | "VOLUNTEER" | "NOSHOW" | "CANCEL" | "BADGE" | "CERT" | "GAME" | "STREAK" | "POINTS" | "VIOLATION";
export type Tone = "good" | "bad" | "neutral";
export type JourneyEvent = { at: Date; type: JourneyType; title: string; detail?: string; tone: Tone };
export type MonthRow = { key: string; label: string; attend: number; volunteerHours: number; points: number; checkins: number; games: number; violations: number };
export type Signal = { label: string; before: number; after: number; unit: string; tone: Tone; note: string };

export const TYPE_LABEL: Record<JourneyType, string> = {
  JOIN: "Gia nhập", ATTEND: "Hoạt động", VOLUNTEER: "Tình nguyện", NOSHOW: "Đăng ký nhưng vắng", CANCEL: "Hủy đăng ký",
  BADGE: "Huy hiệu", CERT: "Khen thưởng", GAME: "Trò chơi", STREAK: "Điểm danh liên tục", POINTS: "Điều chỉnh điểm", VIOLATION: "Vi phạm",
};

const ICT = 7 * 3600_000;
const VOL_PREFIX = "Tình nguyện: ";
const monthKey = (d: Date) => new Date(d.getTime() + ICT).toISOString().slice(0, 7);
const monthLabel = (k: string) => `${k.slice(5)}/${k.slice(0, 4)}`;
export const schoolYearLabel = (d: Date) => { const y = schoolYearStart(d); return `Năm học ${y}–${y + 1}`; };

/** Danh sách tháng liên tiếp từ `from` đến `to` (đủ cả tháng không có hoạt động, để biểu đồ không bị đứt quãng). */
function months(from: Date, to: Date): string[] {
  const out: string[] = [];
  let [y, m] = monthKey(from).split("-").map(Number);
  const end = monthKey(to);
  for (;;) {
    const k = `${y}-${String(m).padStart(2, "0")}`;
    out.push(k);
    if (k >= end || out.length > 120) break;
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

const avg = (rows: MonthRow[], f: (r: MonthRow) => number) => (rows.length ? rows.reduce((s, r) => s + f(r), 0) / rows.length : 0);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** So sánh 3 tháng gần nhất với 3 tháng liền trước. Chỉ mô tả số liệu, không kết luận về con người. */
function signalsOf(rows: MonthRow[], withViolations: boolean): Signal[] {
  if (rows.length < 4) return [];
  const n = Math.min(3, Math.floor(rows.length / 2));
  const after = rows.slice(-n), before = rows.slice(-2 * n, -n);
  const mk = (label: string, unit: string, f: (r: MonthRow) => number, higherIsBetter: boolean): Signal | null => {
    const b = r1(avg(before, f)), a = r1(avg(after, f));
    if (b === 0 && a === 0) return null;
    const diff = a - b;
    const tone: Tone = Math.abs(diff) < Math.max(0.5, b * 0.25) ? "neutral" : (diff > 0) === higherIsBetter ? "good" : "bad";
    const pct = b > 0 ? ` (${diff > 0 ? "+" : ""}${Math.round((diff / b) * 100)}%)` : "";
    return { label, before: b, after: a, unit, tone, note: tone === "neutral" ? `Ổn định, khoảng ${a} ${unit}` : `${diff > 0 ? "Tăng" : "Giảm"} từ ${b} lên ${a} ${unit}${pct}`.replace("lên", diff > 0 ? "lên" : "xuống") };
  };
  return [
    mk("Tham gia hoạt động", "lần/tháng", (r) => r.attend, true),
    mk("Giờ tình nguyện", "giờ/tháng", (r) => r.volunteerHours, true),
    mk("Ngày điểm danh trên web", "ngày/tháng", (r) => r.checkins, true),
    mk("Trò chơi hoàn thành", "lượt/tháng", (r) => r.games, true),
    withViolations ? mk("Vi phạm nề nếp", "lần/tháng", (r) => r.violations, false) : null,
  ].filter((x): x is Signal => !!x);
}

export async function getMemberJourney(memberId: string, opts: { withViolations: boolean }) {
  const now = new Date();
  const m = await db.member.findUniqueOrThrow({
    where: { id: memberId },
    select: { id: true, fullName: true, isDoanVien: true, joinedAt: true, createdAt: true, dateOfBirth: true, cohort: true, totalPoints: true, volunteerMinutes: true, departmentId: true, status: true, class: { select: { name: true } }, department: { select: { name: true } } },
  });
  const [att, regs, badges, certs, quizzes, checkins, adjust, viol, volPoints, volRequests] = await Promise.all([
    db.attendance.findMany({ where: { memberId }, select: { checkedInAt: true, method: true, activity: { select: { title: true, points: true, volunteerHours: true, category: { select: { name: true } } } } } }),
    db.activityRegistration.findMany({ where: { memberId }, select: { status: true, updatedAt: true, activityId: true, activity: { select: { title: true, startAt: true, endAt: true, cancelledAt: true } } } }),
    db.memberBadge.findMany({ where: { memberId }, select: { awardedAt: true, badge: { select: { name: true, description: true } } } }),
    db.certificate.findMany({ where: { memberId, revokedAt: null }, select: { issuedAt: true, kind: true, title: true, reason: true } }),
    db.quizAttempt.findMany({ where: { memberId, finishedAt: { not: null } }, select: { finishedAt: true, total: true, correctCount: true, quiz: { select: { title: true } } } }),
    db.dailyCheckin.findMany({ where: { memberId }, select: { day: true, streak: true, createdAt: true } }),
    db.pointTransaction.findMany({ where: { memberId, type: "ADJUSTMENT" }, select: { createdAt: true, points: true, reason: true } }),
    opts.withViolations ? db.violation.findMany({ where: { memberId }, select: { recordedAt: true, type: true, content: true } }) : Promise.resolve([]),
    // Hoạt động hiện nay = đợt tình nguyện của cả Chi đoàn: khi bí thư bấm Hoàn thành, mỗi đoàn viên được cộng điểm ACTIVITY "Tình nguyện: <việc>"
    db.pointTransaction.findMany({ where: { memberId, type: "ACTIVITY", reason: { startsWith: VOL_PREFIX } }, select: { createdAt: true, points: true, reason: true } }),
    db.volunteerRequest.findMany({ where: { departmentId: m.departmentId, status: "COMPLETED" }, select: { task: true, hours: true, completedAt: true } }),
  ]);
  const attended = new Set((await db.attendance.findMany({ where: { memberId }, select: { activityId: true } })).map((a) => a.activityId));

  const ev: JourneyEvent[] = [];
  const hoursByMonth = new Map<string, number>();
  if (m.isDoanVien && m.joinedAt) ev.push({ at: m.joinedAt, type: "JOIN", title: "Được kết nạp vào Đoàn", detail: `Chi đoàn ${m.department.name}`, tone: "good" });
  ev.push({ at: m.createdAt, type: "JOIN", title: m.isDoanVien ? "Bắt đầu sinh hoạt trên hệ thống" : "Tham gia hệ thống (thanh niên, chưa vào Đoàn)", detail: `Lớp ${m.class.name}`, tone: "neutral" });
  for (const a of att) {
    const hours = a.activity.volunteerHours;
    if (hours > 0) hoursByMonth.set(monthKey(a.checkedInAt), (hoursByMonth.get(monthKey(a.checkedInAt)) ?? 0) + hours);
    ev.push({ at: a.checkedInAt, type: hours > 0 ? "VOLUNTEER" : "ATTEND", title: a.activity.title, detail: [a.activity.category.name, hours > 0 ? `${hours} giờ tình nguyện` : "", a.activity.points ? `+${a.activity.points} điểm` : "", a.method === "MANUAL" ? "điểm danh hộ" : ""].filter(Boolean).join(" · "), tone: "good" });
  }
  // Tình nguyện của Chi đoàn: giờ lấy từ đợt tình nguyện cùng tên, gần ngày nhận điểm nhất
  const volHours = new Map<string, number>();
  const volEvents = volPoints.map((p) => {
    const task = p.reason.slice(VOL_PREFIX.length);
    const req = volRequests.filter((r) => r.task === task).sort((a, b) => Math.abs((a.completedAt?.getTime() ?? 0) - p.createdAt.getTime()) - Math.abs((b.completedAt?.getTime() ?? 0) - p.createdAt.getTime()))[0];
    const hours = req?.hours ?? 0;
    volHours.set(monthKey(p.createdAt), (volHours.get(monthKey(p.createdAt)) ?? 0) + hours);
    ev.push({ at: p.createdAt, type: "VOLUNTEER", title: task, detail: [hours > 0 ? `${hours} giờ tình nguyện` : "", p.points ? `+${p.points} điểm` : "", "cả Chi đoàn"].filter(Boolean).join(" · "), tone: "good" });
    return { at: p.createdAt, hours };
  });
  for (const r of regs) {
    if (r.status === "CANCELLED") ev.push({ at: r.updatedAt, type: "CANCEL", title: `Hủy đăng ký: ${r.activity.title}`, tone: "neutral" });
    else if (!attended.has(r.activityId) && !r.activity.cancelledAt && r.activity.endAt < now) ev.push({ at: r.activity.startAt, type: "NOSHOW", title: `Đăng ký nhưng không có mặt: ${r.activity.title}`, tone: "bad" });
  }
  for (const b of badges) ev.push({ at: b.awardedAt, type: "BADGE", title: `Đạt huy hiệu “${b.badge.name}”`, detail: b.badge.description, tone: "good" });
  for (const c of certs) ev.push({ at: c.issuedAt, type: "CERT", title: c.title, detail: c.reason, tone: "good" });
  for (const q of quizzes) ev.push({ at: q.finishedAt!, type: "GAME", title: `Hoàn thành trò chơi: ${q.quiz.title}`, detail: `Đúng ${q.correctCount}/${q.total} câu`, tone: "neutral" });
  for (const c of checkins) if ([7, 30, 60, 100].includes(c.streak)) ev.push({ at: c.createdAt, type: "STREAK", title: `Điểm danh ${c.streak} ngày liên tiếp`, tone: "good" });
  for (const p of adjust) ev.push({ at: p.createdAt, type: "POINTS", title: `${p.points > 0 ? "Cộng" : "Trừ"} ${Math.abs(p.points)} điểm`, detail: p.reason, tone: p.points > 0 ? "good" : "bad" });
  for (const v of viol) ev.push({ at: v.recordedAt, type: "VIOLATION", title: `Vi phạm: ${v.type}`, detail: v.content, tone: "bad" });
  ev.sort((a, b) => a.at.getTime() - b.at.getTime());

  const start = ev[0]?.at ?? m.createdAt;
  const rows = new Map<string, MonthRow>(months(start, now).map((k) => [k, { key: k, label: monthLabel(k), attend: 0, volunteerHours: 0, points: 0, checkins: 0, games: 0, violations: 0 }]));
  const row = (d: Date) => rows.get(monthKey(d));
  for (const a of att) { const r = row(a.checkedInAt); if (r) r.attend++; }
  for (const v of volEvents) { const r = row(v.at); if (r) r.attend++; }
  for (const [k, h] of [...hoursByMonth, ...volHours]) { const r = rows.get(k); if (r) r.volunteerHours = r1(r.volunteerHours + h); }
  for (const c of checkins) { const r = rows.get(c.day.slice(0, 7)); if (r) r.checkins++; }
  for (const q of quizzes) { const r = row(q.finishedAt!); if (r) r.games++; }
  for (const v of viol) { const r = row(v.recordedAt); if (r) r.violations++; }
  const monthly = [...rows.values()];
  const totals = {
    activities: att.length + volEvents.length, volunteerHours: r1([...hoursByMonth.values(), ...volHours.values()].reduce((s, h) => s + h, 0)), points: m.totalPoints, badges: badges.length, certs: certs.length,
    checkinDays: checkins.length, games: quizzes.length, noShows: ev.filter((e) => e.type === "NOSHOW").length, violations: viol.length,
  };
  const sinceJoin = m.joinedAt ?? m.createdAt;
  return { member: m, events: ev, monthly, totals, signals: signalsOf(monthly, opts.withViolations), sinceJoin };
}
