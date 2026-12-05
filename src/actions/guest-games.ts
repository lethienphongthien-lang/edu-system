"use server";

import { run, UserError } from "@/lib/action";
import { requireUser } from "@/lib/auth/session";
import { loadGuestPlayState, recordGuestAnswer, startGuestAttempt } from "@/lib/services/guest-games";

async function guest() {
  const user = await requireUser({ allowGuest: true });
  if (user.role !== "GUEST") throw new UserError("Chức năng này dành cho tài khoản khách");
  return user;
}

export async function startGuestQuizAction(quizId: string) {
  return run<{ attemptId: string }>(async () => ({ data: await startGuestAttempt((await guest()).id, quizId) }));
}

export async function getGuestPlayStateAction(attemptId: string) {
  return run(async () => {
    const st = await loadGuestPlayState(attemptId, (await guest()).id);
    if (!st) throw new UserError("Không tìm thấy lượt chơi");
    return { data: st };
  });
}

export async function answerGuestQuizAction(attemptId: string, questionId: string, response: unknown) {
  return run(async () => ({ data: await recordGuestAnswer(attemptId, (await guest()).id, questionId, typeof response === "string" ? response.slice(0, 120) : response) }));
}
