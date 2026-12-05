import Link from "next/link";
import { redirect } from "next/navigation";
import { CarFront, Gamepad2, HeartHandshake } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { PageTitle } from "@/components/public/blocks";
import { GuestAccountPanel } from "@/components/layout/guest-account-panel";
import { COUNSELING } from "@/lib/guest";

export const metadata = { title: "Tài khoản khách", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function GuestHomePage() {
  const user = await requireUser({ allowGuest: true, next: "/khach" });
  if (user.role !== "GUEST") redirect("/dashboard");
  const threads = await db.feedback.findMany({ where: { userId: user.id, category: COUNSELING }, select: { guestSeenAt: true, messages: { where: { fromStaff: true }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } } });
  const unread = threads.filter((t) => t.messages[0] && (!t.guestSeenAt || t.messages[0].createdAt > t.guestSeenAt)).length;
  const cards = [
    { href: "/tro-choi", icon: Gamepad2, title: "Trò chơi", desc: "Chơi các trò chơi kiến thức của trường. Khách chơi để vui, không có điểm." },
    { href: "/on-thi-gplx", icon: CarFront, title: "Ôn thi bằng lái xe", desc: "Luyện đề thi lý thuyết GPLX; tiến độ được lưu theo tài khoản, dùng được trên mọi thiết bị." },
    { href: "/khach/tu-van", icon: HeartHandshake, title: "Tư vấn tâm lý", desc: "Gửi tâm sự riêng tư và nhận phản hồi ngay trong hộp thư.", badge: unread ? `${unread} phản hồi mới` : undefined },
  ];
  return (
    <div className="space-y-6">
      <PageTitle title={`Xin chào, ${user.fullName}`} description="Tài khoản khách dành cho người ngoài trường: chơi trò chơi, ôn thi bằng lái xe và gửi thư tư vấn tâm lý riêng tư." />
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="group relative rounded-xl border border-border bg-white/85 p-4 shadow-xs transition hover:border-primary/50 hover:shadow-md">
            {c.badge && <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-white">{c.badge}</span>}
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><c.icon className="size-5" /></span>
            <h2 className="mt-3 font-semibold group-hover:text-primary">{c.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{c.desc}</p>
          </Link>
        ))}
      </div>
      <section className="rounded-xl border border-border bg-white/85 p-5">
        <h2 className="mb-1 font-semibold">Tài khoản</h2>
        <p className="mb-4 text-sm text-slate-600">Tên đăng nhập: <b>{user.username}</b></p>
        <GuestAccountPanel />
      </section>
    </div>
  );
}
