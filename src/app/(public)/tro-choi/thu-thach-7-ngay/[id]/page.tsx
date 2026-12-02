import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { ChallengeFeedbackForm, SubmitChallengeForm } from "@/components/challenge/forms";
import { CHALLENGE_DAYS, CHALLENGE_PATH, challengeDay } from "@/lib/challenge";
import { db } from "@/lib/db";
import { getChallengeViewer, reviewableChallengeEntries } from "@/lib/services/challenge";

import { homeroomAccounts } from "@/lib/services/edu-integration";

const PAGE_SIZE = 12;

export default async function ChallengePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ id }, query, viewer] = await Promise.all([params, searchParams, getChallengeViewer()]);
  const challenge = await db.sevenDayChallenge.findUnique({ where: { id }, select: { title: true, startsOn: true, questions: true } });
  if (!challenge) notFound();

  const requestedPage = Number(query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1000 ? requestedPage : 1;
  const canReview = !!viewer && (viewer.isAdmin || viewer.departments.length > 0);
  const [ownEntries, reviewEntries] = await Promise.all([
    viewer?.canSubmit ? db.challengeSubmission.findMany({
      where: { challengeId: id, authorId: viewer.id },
      select: { id: true, day: true, answer: true, feedback: true, reviewer: { select: { fullName: true } } },
    }) : [],
    viewer && canReview ? db.challengeSubmission.findMany({
      where: { ...reviewableChallengeEntries(viewer), challengeId: id, authorId: { not: viewer.id }, feedback: null },
      orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1,
      select: { id: true, day: true, answer: true, author: { select: { fullName: true, member: { select: { department: { select: { name: true } } } } } } },
    }) : [],
  ]);
  const teacherAnswers = viewer?.studentDepartmentId && ownEntries.length
    ? await db.challengeSubmission.findMany({
      where: {
        challengeId: id,
        authorId: { in: await homeroomAccounts(viewer.studentDepartmentId) },
        day: { in: ownEntries.map((entry) => entry.day) },
      },
      select: { id: true, day: true, answer: true, author: { select: { fullName: true } } },
    })
    : [];
  const submissions = new Map(ownEntries.map((entry) => [entry.day, entry]));
  const today = challengeDay(challenge.startsOn);
  const path = `${CHALLENGE_PATH}/${id}`;

  return (
    <div className="space-y-4">
      <Link href={CHALLENGE_PATH} className="inline-flex items-center gap-2 text-sm font-medium text-primary"><ArrowLeft className="size-4" aria-hidden />Thử thách 7 ngày</Link>
      <header className="rounded-xl bg-primary-dark p-6 text-white">
        <h1 className="break-words text-3xl font-bold">{challenge.title}</h1>
        <p className="mt-2 text-blue-100">{today < 1 ? "Sắp diễn ra" : today <= CHALLENGE_DAYS ? `Ngày ${today} / 7 · Có thể trả lời các câu đã mở trong đợt` : "Đợt thử thách đã kết thúc"}</p>
        {viewer?.canSubmit && (
          <div className="mt-4 max-w-sm">
            <p className="mb-1 text-sm font-semibold">{ownEntries.length === CHALLENGE_DAYS ? "Đã trả lời đủ 7 câu!" : `${ownEntries.length}/7 câu đã trả lời`}</p>
            <progress aria-label="Tiến độ hoàn thành" className="h-2 w-full accent-sky-400" value={ownEntries.length} max={CHALLENGE_DAYS} />
          </div>
        )}
        {!viewer && <Link href={`/login?next=${path}`} className="mt-3 inline-block text-sm font-semibold underline">Đăng nhập để trả lời</Link>}
      </header>

      <ol className="grid gap-3 xl:grid-cols-2">
        {challenge.questions.map((question, index) => {
          const day = index + 1;
          const entry = submissions.get(day);
          const canSubmit = viewer?.canSubmit && today >= day && today <= CHALLENGE_DAYS;
          return (
            <li key={day} className="min-w-0 space-y-3 rounded-lg border border-border bg-white p-4">
              <h2 className="flex items-center gap-2 font-semibold text-primary-dark">
                {entry ? <CheckCircle2 className="size-4 text-emerald-700" aria-hidden /> : today < day ? <Lock className="size-4 text-muted" aria-hidden /> : null}
                Ngày {day}
                {entry && <span className="text-xs font-medium text-emerald-700">Đã trả lời</span>}
              </h2>
              <p className="whitespace-pre-wrap break-words text-sm">{today < day ? "Câu đố chưa mở." : question}</p>
              {entry ? (
                <>
                  <p className="whitespace-pre-wrap break-words rounded-md bg-slate-100 p-3 text-sm text-slate-800"><strong>Bạn trả lời:</strong> {entry.answer}</p>
                  {teacherAnswers.filter((teacher) => teacher.day === day).map((teacher) => (
                    <p key={teacher.id} className="whitespace-pre-wrap break-words rounded-md bg-emerald-50 p-3 text-sm text-slate-800"><strong>{teacher.author.fullName} (GVCN):</strong> {teacher.answer}</p>
                  ))}
                  {entry.feedback && <p className="break-words rounded-md bg-blue-50 p-3 text-sm text-slate-800"><strong>{entry.reviewer?.fullName ?? "Phản hồi"}:</strong> {entry.feedback}</p>}
                </>
              ) : canSubmit ? <SubmitChallengeForm challengeId={id} day={day} /> : null}
            </li>
          );
        })}
      </ol>

      {canReview && (
        <section className="space-y-3 rounded-lg border border-border bg-white p-4">
          <h2 className="text-lg font-bold text-primary-dark">Câu trả lời chờ phản hồi</h2>
          {reviewEntries.length === 0 && <p className="text-sm text-muted">Trang này chưa có câu trả lời chờ phản hồi.</p>}
          <ul className="grid gap-3 xl:grid-cols-2">
            {reviewEntries.slice(0, PAGE_SIZE).map((entry) => (
              <li key={entry.id} className="min-w-0 space-y-3 rounded-md border border-border p-3">
                <p className="break-words text-sm font-semibold">{entry.author.fullName} · {entry.author.member?.department.name ?? "Giáo viên"} · Ngày {entry.day}</p>
                <p className="whitespace-pre-wrap break-words text-sm">{entry.answer}</p>
                <ChallengeFeedbackForm challengeId={id} submissionId={entry.id} />
              </li>
            ))}
          </ul>
          <nav aria-label="Phân trang câu trả lời chờ phản hồi" className="flex gap-4 text-sm font-medium text-primary">
            {page > 1 && <Link href={`${path}?page=${page - 1}`}>Trang trước</Link>}
            {reviewEntries.length > PAGE_SIZE && page < 1000 && <Link href={`${path}?page=${page + 1}`}>Trang sau</Link>}
          </nav>
        </section>
      )}
    </div>
  );
}
