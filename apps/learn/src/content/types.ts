import type { Grading } from "@/lib/grading";

export type Question = { id: string; q: string; options: string[]; answer: number; explain: string };

/** Một bộ câu hỏi: có thể kèm đoạn văn (đọc) hoặc bản đọc bằng giọng nói (nghe). */
export type QuizSet = { id: string; title: string; tag?: string; passage?: string; speech?: { lang: string; text: string }; questions: Question[] };
export type WritingTask = { id: string; title: string; tag?: string; minWords: number; minutes: number; prompt: string; tips: string[] };
export type SpeakingTask = { id: string; title: string; tag?: string; prompt: string; prepSeconds: number; speakSeconds: number; points?: string[] };
export type FlashCard = { id: string; front: string; back: string; hint?: string; example?: string; tag?: string };

type Base = { slug: string; title: string; desc: string; color: string };
export type Module =
  | (Base & { kind: "quiz"; sets: QuizSet[] })
  | (Base & { kind: "writing"; tasks: WritingTask[] })
  | (Base & { kind: "speaking"; tasks: SpeakingTask[] })
  | (Base & { kind: "flashcards"; cards: FlashCard[]; speakLang?: string });

export type Subject = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  grading: Grading;
  modules: Module[];
  /** Phòng thi thử: ghép các mô-đun trắc nghiệm, có đồng hồ. */
  exam?: { minutes: number; modules: string[] };
};
