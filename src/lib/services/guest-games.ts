import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { UserError } from "@/lib/action";
import { GRACE_MS, correctAnswerText, gradeAnswer, streaks, toPublicQuestion, type AnswerFeedback, type PlayState, type StoredQuestion } from "@/lib/services/games";

/**
 * Chơi trò chơi dành cho tài khoản KHÁCH. Dùng lại cách chấm điểm và đồng hồ của đoàn viên (mọi kiểm tra ở máy chủ),
 * nhưng không có điểm, không gắn với đoàn viên, không vào thống kê hay bảng xếp hạng. Khách chỉ chơi được trò toàn trường.
 */
const includeAll = { quiz: { include: { questions: { orderBy: { position: "asc" as const } } } }, answers: { select: { correct: true, question: { select: { position: true } } } } };

export async function startGuestAttempt(userId: string, quizId: string): Promise<{ attemptId: string }> {
  const now = new Date();
  const quiz = await db.quiz.findFirst({ where: { id: quizId, published: true }, include: { _count: { select: { questions: true } } } });
  if (!quiz) throw new UserError("Không tìm thấy trò chơi");
  const existing = await db.guestQuizAttempt.findUnique({ where: { quizId_userId: { quizId, userId } } });
  if (existing) return { attemptId: existing.id }; // đã chơi: xem lại kết quả hoặc chơi tiếp
  if (quiz.departmentIds.length > 0) throw new UserError("Trò chơi này chỉ dành cho một số Chi đoàn");
  if (quiz.startsAt && quiz.startsAt > now) throw new UserError("Trò chơi chưa mở");
  if (quiz.endsAt && quiz.endsAt < now) throw new UserError("Trò chơi đã kết thúc");
  if (quiz._count.questions === 0) throw new UserError("Trò chơi chưa có câu hỏi");
  try {
    const a = await db.guestQuizAttempt.create({ data: { quizId, userId, total: quiz._count.questions } });
    return { attemptId: a.id };
  } catch {
    const again = await db.guestQuizAttempt.findUnique({ where: { quizId_userId: { quizId, userId } } }); // hai lần bấm cùng lúc
    if (again) return { attemptId: again.id };
    throw new UserError("Không bắt đầu được trò chơi");
  }
}

export async function recordGuestAnswer(attemptId: string, userId: string, questionId: string | null, response: unknown, now = new Date()): Promise<AnswerFeedback> {
  return db.$transaction(async (tx) => {
    const attempt = await tx.guestQuizAttempt.findUnique({ where: { id: attemptId }, include: includeAll });
    if (!attempt || attempt.userId !== userId) throw new UserError("Không tìm thấy lượt chơi");
    if (attempt.finishedAt) throw new UserError("Bạn đã hoàn thành trò chơi này");
    const q = attempt.quiz.questions[attempt.currentIndex];
    if (!q) throw new UserError("Lượt chơi không hợp lệ");
    if (questionId && q.id !== questionId) throw new UserError("Câu hỏi đã thay đổi, hãy tải lại trang");
    if (!attempt.questionStarted) throw new UserError("Câu hỏi chưa được hiển thị");
    const limit = attempt.quiz.secondsPerQuestion * 1000;
    const elapsed = now.getTime() - attempt.questionShownAt.getTime();
    const timedOut = response === null || elapsed > limit + GRACE_MS;
    const stored: StoredQuestion = { id: q.id, kind: q.kind, options: q.options, correct: q.correct };
    const correct = !timedOut && gradeAnswer(stored, response);
    const next = attempt.currentIndex + 1;
    const moved = await tx.guestQuizAttempt.updateMany({ where: { id: attemptId, currentIndex: attempt.currentIndex, finishedAt: null, questionStarted: true }, data: { currentIndex: next, questionShownAt: now, questionStarted: false } });
    if (moved.count === 0) throw new UserError("Câu hỏi này đã được trả lời");
    await tx.guestQuizAnswer.create({ data: { attemptId, questionId: q.id, response: response === null ? Prisma.JsonNull : (response as Prisma.InputJsonValue), correct, timeMs: Math.min(elapsed, limit) } });
    const flags = [...attempt.answers].sort((a, b) => a.question.position - b.question.position).map((a) => a.correct).concat(correct);
    const st = streaks(flags);
    const base = { correct, timedOut, correctText: correctAnswerText(stored), explanation: q.explanation, streak: st.cur };
    if (next < attempt.total) return { ...base, finished: false };
    const correctCount = flags.filter(Boolean).length;
    await tx.guestQuizAttempt.update({ where: { id: attemptId }, data: { finishedAt: now, correctCount, bestStreak: st.best } });
    return { ...base, finished: true, result: { correctCount, total: attempt.total, earned: 0, awarded: 0, capped: false, bestStreak: st.best, cap: 0, usedAfter: 0, badges: [] } };
  });
}

export async function loadGuestPlayState(attemptId: string, userId: string): Promise<PlayState | null> {
  for (let guard = 0; guard < 40; guard++) {
    const a = await db.guestQuizAttempt.findUnique({ where: { id: attemptId }, include: includeAll });
    if (!a || a.userId !== userId) return null;
    const flags = [...a.answers].sort((x, y) => x.question.position - y.question.position).map((x) => x.correct);
    const st = streaks(flags);
    const base = { attemptId: a.id, quiz: { id: a.quizId, title: a.quiz.title, theme: a.quiz.theme, seconds: a.quiz.secondsPerQuestion, points: 0 }, total: a.total };
    if (a.finishedAt) return { ...base, index: a.total, correctSoFar: a.correctCount, streak: st.cur, marks: flags, question: null, remainingMs: 0, finished: true, summary: { correctCount: a.correctCount, total: a.total, earned: 0, awarded: 0, bestStreak: a.bestStreak } };
    const q = a.quiz.questions[a.currentIndex];
    const limit = a.quiz.secondsPerQuestion * 1000;
    if (!a.questionStarted) {
      await db.guestQuizAttempt.updateMany({ where: { id: a.id, questionStarted: false, finishedAt: null }, data: { questionStarted: true, questionShownAt: new Date() } });
      continue;
    }
    const elapsed = Date.now() - a.questionShownAt.getTime();
    if (elapsed > limit + GRACE_MS) { await recordGuestAnswer(attemptId, userId, q.id, null).catch(() => {}); continue; }
    return { ...base, index: a.currentIndex, correctSoFar: flags.filter(Boolean).length, streak: st.cur, marks: flags, question: toPublicQuestion(q, a.id), remainingMs: Math.max(0, limit - elapsed), finished: false, summary: null };
  }
  return null;
}
