import Link from "next/link";
import { Camera, ChevronRight } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { CreateChallengeForm } from "@/components/challenge/forms";
import { CHALLENGE_DAYS, CHALLENGE_PATH, challengeDay } from "@/lib/challenge";
import { db } from "@/lib/db";
import { getChallengeViewer } from "@/lib/services/challenge";
import { toDateInput } from "@/utils";

export const metadata = { title: "Thử thách 7 ngày" };

export default async function ChallengeListPage() {
  const [viewer, challenges] = await Promise.all([
    getChallengeViewer(),
    db.sevenDayChallenge.findMany({ orderBy: [{ startsOn: "desc" }, { createdAt: "desc" }], select: { id: true, title: true, startsOn: true } }),
  ]);
  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC" });

  return (
    <div className="space-y-5">
      <header className="rounded-xl bg-primary-dark p-6 text-white sm:p-8">
        <Camera className="mb-3 size-7 text-blue-200" aria-hidden />
        <h1 className="text-3xl font-bold">Thử thách 7 ngày</h1>
        <p className="mt-2 max-w-xl text-blue-100">Mỗi ngày, Đoàn trường mở một câu đố. Học sinh và giáo viên chủ nhiệm cùng trả lời và trao đổi.</p>
        {!viewer && <Link className="mt-4 inline-block font-semibold underline" href={`/login?next=${CHALLENGE_PATH}`}>Đăng nhập để tham gia</Link>}
        {viewer?.isGuestTeacher && <form action={logoutAction} className="mt-4 text-sm">{viewer.name} · <button className="underline">Đăng xuất</button></form>}
      </header>
      {viewer?.isAdmin && (
        <details className="rounded-lg border border-border bg-white p-4">
          <summary className="cursor-pointer font-semibold text-primary-dark">Tạo thử thách cho toàn trường</summary>
          <div className="mt-4"><CreateChallengeForm today={toDateInput(today)} /></div>
        </details>
      )}
      {challenges.length === 0 ? (
        <p className="rounded-lg border border-border bg-white p-5 text-sm text-muted">Đoàn trường chưa đăng thử thách nào.</p>
      ) : (
        <ul className="space-y-2">
          {challenges.map(({ id, title, startsOn }) => {
            const day = challengeDay(startsOn, today);
            const status = day < 1 ? "Sắp diễn ra" : day <= CHALLENGE_DAYS ? `Đang diễn ra · Ngày ${day}/7` : "Đã kết thúc";
            return (
              <li key={id}>
                <Link href={`${CHALLENGE_PATH}/${id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white p-4 hover:border-primary">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold text-primary-dark">{title}</span>
                    <span className="mt-1 block text-sm text-muted">{status} · Bắt đầu {dateLabel.format(startsOn)}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
