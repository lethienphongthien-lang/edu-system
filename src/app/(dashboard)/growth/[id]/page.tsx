import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowDownRight, ArrowLeft, ArrowUpRight, Award, CalendarCheck, Flame, Gamepad2, HandHeart, Medal, Minus, SlidersHorizontal, UserMinus, UserPlus, XCircle, type LucideIcon } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getMemberForUser } from "@/lib/services/queries";
import { getMemberJourney, schoolYearLabel, TYPE_LABEL, type JourneyType, type Tone } from "@/lib/services/member-journey";
import { buttonClass } from "@/components/ui/button";
import { Avatar, PageHeader } from "@/components/ui/misc";
import { MonthlyBars } from "@/components/members/monthly-bars";
import { formatDate, str } from "@/utils";

export async function generateMetadata() { return { title: "Quá trình trưởng thành" }; }

const TEXT: Record<Tone, string> = { good: "text-emerald-500", bad: "text-red-500", neutral: "text-muted" };
const RING: Record<Tone, string> = { good: "bg-emerald-500/15 text-emerald-500", bad: "bg-red-500/15 text-red-500", neutral: "bg-slate-500/15 text-slate-400" };
const ICON: Record<JourneyType, LucideIcon> = { JOIN: UserPlus, ATTEND: CalendarCheck, VOLUNTEER: HandHeart, NOSHOW: UserMinus, CANCEL: XCircle, BADGE: Medal, CERT: Award, GAME: Gamepad2, STREAK: Flame, POINTS: SlidersHorizontal, VIOLATION: AlertTriangle };
// Màu cố định theo từng loại số liệu (không đổi theo thứ hạng): xanh dương, xanh lá, xanh ngọc, đỏ cho vi phạm, tím
const C = { attend: "#338ced", volunteer: "#0aac23", checkin: "#00a888", violation: "#eb6263", game: "#9887ef" };

function Tile({ label, value, hint, icon: Icon }: { label: string; value: React.ReactNode; hint?: string; icon: LucideIcon }) {
  return (
    <div className="rounded-lg border border-border bg-white/85 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" />{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

export default async function MemberJourneyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // BCH xem tất cả; bí thư / tài khoản Chi đoàn (giáo viên chủ nhiệm) xem lớp mình; đoàn viên chỉ xem của mình: do memberScope quyết định.
  const user = await requireRole(["ADMIN", "SECRETARY", "DEPARTMENT_ACCOUNT", "MONITOR", "MEMBER"]);
  const { id } = await params;
  // Đoàn viên chỉ mở được đúng mã của mình (getMemberForUser với đoàn viên luôn trả hồ sơ của chính họ, nên phải chặn mã khác ở đây)
  if ((user.role === "MEMBER" || user.role === "MONITOR") && id !== user.memberId) notFound();
  const member = await getMemberForUser(user, id); // ngoài phạm vi -> 404 (chống xem hồ sơ người khác bằng cách đoán mã)
  if (!member) notFound();
  const staff = user.role === "ADMIN" || user.role === "SECRETARY" || user.role === "DEPARTMENT_ACCOUNT";
  const withViolations = staff; // cùng nhóm vai trò được vào trang Vi phạm; đoàn viên không thấy mục này
  const selfView = user.memberId === member.id;
  const j = await getMemberJourney(member.id, { withViolations });
  const filter = str((await searchParams).loai) as JourneyType | undefined;
  const types = [...new Set(j.events.map((e) => e.type))];
  const shown = filter && types.includes(filter) ? j.events.filter((e) => e.type === filter) : j.events;

  // Gom theo năm học rồi theo tháng
  const groups = new Map<string, Map<string, typeof shown>>();
  for (const e of shown) {
    const sy = schoolYearLabel(e.at);
    const mk = new Date(e.at.getTime() + 7 * 3600_000).toISOString().slice(0, 7);
    const g = groups.get(sy) ?? new Map();
    g.set(mk, [...(g.get(mk) ?? []), e]);
    groups.set(sy, g);
  }
  const monthsSince = Math.max(1, Math.round((Date.now() - j.sinceJoin.getTime()) / (30.4 * 86400_000)));
  const base = `/growth/${member.id}`;

  return (
    <>
      <PageHeader title="Quá trình trưởng thành" description={`${selfView ? "Của bạn" : member.fullName} · Lớp ${member.class.name} · Chi đoàn ${member.department.name}`}
        actions={<>
          {staff && <Link href="/growth" className={buttonClass("secondary")}><ArrowLeft className="size-4" />Danh sách</Link>}
          {staff && <Link href={`/members/${member.id}`} className={buttonClass("secondary")}>Hồ sơ</Link>}
          {selfView && !staff && <Link href="/profile" className={buttonClass("secondary")}><ArrowLeft className="size-4" />Hồ sơ của tôi</Link>}
        </>} />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-gradient-to-r from-primary/10 via-transparent to-transparent p-4">
        <Avatar name={member.fullName} size={56} />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold">{member.fullName}</div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-slate-500/15 px-2 py-0.5">Lớp {member.class.name}</span>
            <span className="rounded-full bg-slate-500/15 px-2 py-0.5">Chi đoàn {member.department.name}</span>
            <span className="rounded-full bg-slate-500/15 px-2 py-0.5">Mã {member.code}</span>
            {!member.isDoanVien && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-500">Thanh niên, chưa vào Đoàn</span>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">{member.isDoanVien ? "Vào Đoàn" : "Tham gia hệ thống"}</div>
          <div className="text-xl font-semibold tabular-nums">{formatDate(j.sinceJoin)}</div>
          <div className="text-xs text-muted">đã sinh hoạt khoảng {monthsSince} tháng</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Tile icon={CalendarCheck} label="Hoạt động" value={j.totals.activities} hint="lần tham gia" />
        <Tile icon={HandHeart} label="Tình nguyện" value={j.totals.volunteerHours} hint="giờ" />
        <Tile icon={Medal} label="Điểm tích lũy" value={j.totals.points} hint={`${j.totals.badges} huy hiệu · ${j.totals.certs} khen thưởng`} />
        <Tile icon={Flame} label="Điểm danh web" value={j.totals.checkinDays} hint="ngày" />
        <Tile icon={UserMinus} label="Đăng ký nhưng vắng" value={j.totals.noShows} hint="hoạt động đã qua" />
        {withViolations ? <Tile icon={AlertTriangle} label="Vi phạm nề nếp" value={j.totals.violations} hint="lần được ghi nhận" /> : <Tile icon={Gamepad2} label="Trò chơi" value={j.totals.games} hint="lượt hoàn thành" />}
      </div>

      <section className="mt-5">
        <h2 className="mb-2 font-semibold">Diễn biến theo tháng</h2>
        <div className="grid gap-x-6 gap-y-5 rounded-lg border border-border bg-white/85 p-4 md:grid-cols-2">
          <MonthlyBars title="Tham gia hoạt động" unit="lần" rows={j.monthly.map((r) => ({ label: r.label, v: r.attend }))} color={C.attend} />
          <MonthlyBars title="Giờ tình nguyện" unit="giờ" rows={j.monthly.map((r) => ({ label: r.label, v: r.volunteerHours }))} color={C.volunteer} />
          <MonthlyBars title="Điểm danh trên web" unit="ngày" rows={j.monthly.map((r) => ({ label: r.label, v: r.checkins }))} color={C.checkin} />
          {withViolations ? <MonthlyBars title="Vi phạm nề nếp" unit="lần" rows={j.monthly.map((r) => ({ label: r.label, v: r.violations }))} color={C.violation} /> : <MonthlyBars title="Trò chơi hoàn thành" unit="lượt" rows={j.monthly.map((r) => ({ label: r.label, v: r.games }))} color={C.game} />}
        </div>
      </section>

      <section className="mt-5">
        <h2 className="mb-2 font-semibold">Thay đổi gần đây <span className="ml-1 text-xs font-normal text-muted">3 tháng gần nhất so với 3 tháng trước đó</span></h2>
        {j.signals.length === 0 ? (
          <p className="rounded-lg border border-border bg-white/85 p-4 text-sm text-muted">Chưa đủ dữ liệu (cần ít nhất 4 tháng sinh hoạt) để so sánh xu hướng.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {j.signals.map((s) => {
              const Arrow = s.tone === "neutral" ? Minus : s.after > s.before ? ArrowUpRight : ArrowDownRight;
              return (
                <div key={s.label} className="rounded-lg border border-border bg-white/85 p-3">
                  <div className="flex items-center justify-between text-sm font-medium">{s.label}
                    <span className={`inline-flex size-6 items-center justify-center rounded-full ${RING[s.tone]}`}><Arrow className="size-4" /></span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span className="text-lg text-muted">{s.before}</span><span className="text-muted">→</span><span className={`text-2xl font-semibold ${TEXT[s.tone]}`}>{s.after}</span>
                    <span className="text-xs text-muted">{s.unit}</span>
                  </div>
                  <p className={`mt-1 text-xs ${TEXT[s.tone]}`}>{s.note}</p>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Chỉ là số liệu mô tả, không phải đánh giá con người. Cần đặt cạnh bối cảnh (nghỉ ốm, thi cử, chuyển lớp…) trước khi kết luận.</p>
      </section>

      <section className="mt-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="mr-2 font-semibold">Dòng thời gian</h2>
          <Link href={base} className={`rounded-full border px-2.5 py-0.5 text-xs ${!filter ? "border-primary bg-primary text-white" : "border-border text-muted"}`}>Tất cả ({j.events.length})</Link>
          {types.map((t) => <Link key={t} href={`${base}?loai=${t}`} className={`rounded-full border px-2.5 py-0.5 text-xs ${filter === t ? "border-primary bg-primary text-white" : "border-border text-muted"}`}>{TYPE_LABEL[t]}</Link>)}
        </div>
        <div className="rounded-lg border border-border bg-white/85 p-4">
          {[...groups.entries()].map(([sy, months]) => (
            <div key={sy} className="mb-5 last:mb-0">
              <h3 className="mb-3 border-b border-border pb-1 text-sm font-semibold text-primary">{sy}</h3>
              {[...months.entries()].map(([mk, list]) => (
                <div key={mk} className="mb-4 grid gap-x-4 gap-y-1 sm:grid-cols-[7rem_1fr]">
                  <div className="pt-1 text-sm font-semibold text-muted">Tháng {mk.slice(5)}/{mk.slice(0, 4)}<div className="text-xs font-normal">{list.length} sự kiện</div></div>
                  <ol className="space-y-2.5">
                    {list.map((e, i) => {
                      const Icon = ICON[e.type];
                      return (
                        <li key={i} className="flex gap-3">
                          <span className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full ${RING[e.tone]}`} title={TYPE_LABEL[e.type]}><Icon className="size-3.5" /></span>
                          <div className="min-w-0 flex-1 rounded-lg border border-border/70 px-3 py-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                              <span className="text-sm font-medium">{e.title}</span>
                              <span className="text-xs text-muted tabular-nums">{formatDate(e.at)}</span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                              <span className="rounded bg-slate-500/10 px-1.5 py-0.5">{TYPE_LABEL[e.type]}</span>
                              {e.detail && <span>{e.detail}</span>}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          ))}
          {shown.length === 0 && <p className="text-sm text-muted">Chưa có sự kiện nào.</p>}
        </div>
      </section>
      <p className="mt-4 text-xs text-muted">Dữ liệu cá nhân của học sinh: chỉ dùng đúng mục đích quản lý Đoàn. Khi dùng cho nghiên cứu cần được đồng ý và ẩn danh.</p>
    </>
  );
}
