import type { Question, QuizSet, Subject } from "@/content/types";
import { levelOf, scoreFromCorrect, type Grading } from "./grading";

export type ExamPart = { id: string; title: string; sets: QuizSet[] };
export type ExamSnapshot = { title: string; grading: Grading; parts: ExamPart[]; minutes: number };
export type Picks = Record<string, number>;
export const questionKey = (part: number, set: number, question: number) => `${part}:${set}:${question}`;

export function examParts(subject: Subject): ExamPart[] {
  return [...new Set(subject.exam?.modules)].flatMap((id) => {
    const m = subject.modules.find((module) => module.slug === id);
    if (m?.kind !== "quiz") return [];
    const sets = m.sets.filter((set) => set.questions.length);
    return sets.length ? [{ id, title: m.title, sets }] : [];
  });
}

export function questionEntries(parts: ExamPart[]) {
  return parts.flatMap((part, p) => part.sets.flatMap((set, s) => set.questions.map((question, q) => ({
    key: questionKey(p, s, q), question, part: part.title, set: set.title,
  }))));
}

export function publicParts(parts: ExamPart[]) {
  return parts.map((part) => ({
    ...part,
    sets: part.sets.map((set) => ({
      ...set,
      questions: set.questions.map(({ id, q, options }) => ({ id, q, options })),
    })),
  }));
}

export type PublicPart = ReturnType<typeof publicParts>[number];
export type ReviewQuestion = { key: string; question: Question; chosen: number | null; part: string; set: string };
export type Assessment = {
  correct: number; total: number; score: number; scale: number; level: string;
  review: ReviewQuestion[];
  parts: { title: string; correct: number; total: number }[];
};

export function assess(parts: ExamPart[], picked: Picks, grading: Grading): Assessment {
  const review = questionEntries(parts).map((entry) => {
    const chosen = picked?.[entry.key];
    return { ...entry, chosen: Number.isInteger(chosen) && chosen >= 0 && chosen < entry.question.options.length ? chosen : null };
  });
  const correct = review.filter((q) => q.chosen === q.question.answer).length;
  const score = scoreFromCorrect(correct, review.length, grading);
  let offset = 0;
  const summaries = parts.map((part) => {
    const total = part.sets.reduce((n, set) => n + set.questions.length, 0);
    const correct = review.slice(offset, offset + total).filter((q) => q.chosen === q.question.answer).length;
    offset += total;
    return { title: part.title, total, correct };
  });
  return { correct, total: review.length, score, scale: grading.scale, level: levelOf(score, grading), review, parts: summaries };
}
