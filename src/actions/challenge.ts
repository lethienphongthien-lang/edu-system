"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { CHALLENGE_DAYS, CHALLENGE_PATH, challengeDay } from "@/lib/challenge";
import { db } from "@/lib/db";
import { ForbiddenError } from "@/lib/permissions";
import { getChallengeViewer, reviewableChallengeEntries } from "@/lib/services/challenge";

const identifier = z.string().min(1).max(50);

export async function createChallengeAction(form: FormData) {
  return run<{ id: string }>(async () => {
    const viewer = await getChallengeViewer();
    if (!viewer?.isAdmin) throw new ForbiddenError();

    const title = z.string().trim().min(3, "Nhập tên thử thách.").max(100).parse(form.get("title"));
    const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày bắt đầu.").parse(form.get("startsOn"));
    const startsOn = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(startsOn.getTime()) || startsOn.toISOString().slice(0, 10) !== date || challengeDay(startsOn) > 1) {
      throw new UserError("Ngày bắt đầu phải từ hôm nay trở đi.");
    }
    const questions = z.array(z.string().trim().min(5, "Nhập đủ 7 câu đố.").max(300)).length(CHALLENGE_DAYS).parse(form.getAll("question"));
    const challenge = await db.sevenDayChallenge.create({
      data: { title, startsOn, questions, creatorId: viewer.id },
      select: { id: true },
    });
    revalidatePath(CHALLENGE_PATH);
    return { data: challenge, message: "Đã đăng thử thách." };
  });
}

export async function submitChallengeAction(challengeId: string, day: number, form: FormData) {
  return run(async () => {
    const viewer = await getChallengeViewer();
    if (!viewer?.canSubmit) throw new ForbiddenError();

    const id = identifier.parse(challengeId);
    const questionDay = z.number().int().min(1).max(CHALLENGE_DAYS).parse(day);
    const challenge = await db.sevenDayChallenge.findUnique({ where: { id }, select: { startsOn: true, questions: true } });
    if (!challenge?.questions[questionDay - 1]) throw new UserError("Không tìm thấy câu đố.");
    const today = challengeDay(challenge.startsOn);
    if (today < questionDay || today > CHALLENGE_DAYS) throw new UserError("Câu này hiện chưa hoặc đã hết thời gian trả lời.");

    const answer = z.string().trim().min(1, "Nhập câu trả lời.").max(500).parse(form.get("answer"));

    try {
      await db.challengeSubmission.create({ data: {
        challengeId: id, authorId: viewer.id, day: questionDay, answer,
      } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new UserError("Bạn đã trả lời câu này.");
      throw error;
    }
    revalidatePath(`${CHALLENGE_PATH}/${id}`);
    return { message: "Đã gửi câu trả lời." };
  });
}

export async function reviewChallengeAction(challengeId: string, submissionId: string, form: FormData) {
  return run(async () => {
    const viewer = await getChallengeViewer();
    if (!viewer || (!viewer.isAdmin && !viewer.departments.length)) throw new ForbiddenError();

    const feedback = z.string().trim().min(1, "Nhập lời phản hồi.").max(300).parse(form.get("feedback"));
    const id = identifier.parse(challengeId);
    const result = await db.challengeSubmission.updateMany({
      where: {
        ...reviewableChallengeEntries(viewer), id: identifier.parse(submissionId), challengeId: id,
        authorId: { not: viewer.id }, feedback: null,
      },
      data: { feedback, reviewerId: viewer.id },
    });
    if (!result.count) throw new UserError("Câu trả lời đã có phản hồi hoặc ngoài phạm vi phụ trách.");

    revalidatePath(`${CHALLENGE_PATH}/${id}`);
    return { message: "Đã gửi phản hồi." };
  });
}
