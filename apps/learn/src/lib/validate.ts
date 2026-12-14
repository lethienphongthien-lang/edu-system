import type { FlashCard, Question, QuizSet, SpeakingTask, WritingTask } from "@/content/types";
import type { Grading } from "./grading";

export class ValidationError extends Error {}
const bad = (m: string): never => { throw new ValidationError(m); };

const str = (v: unknown, max: number, label: string, required = true): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) bad(`${label} không được để trống`);
  if (s.length > max) bad(`${label} quá dài (tối đa ${max} ký tự)`);
  return s;
};
const int = (v: unknown, min: number, max: number, label: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) bad(`${label} phải là số nguyên từ ${min} đến ${max}`);
  return n;
};
const arr = (v: unknown, max: number, label: string): unknown[] => {
  if (!Array.isArray(v)) return bad(`${label} không hợp lệ`);
  if (v.length > max) bad(`${label} tối đa ${max} mục`);
  return v;
};
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : crypto.randomUUID().slice(0, 8));

export function normalizeQuiz(raw: unknown): QuizSet[] {
  return arr(raw, 200, "Danh sách đề").map((r, i) => {
    const s = obj(r);
    const title = str(s.title, 150, `Đề ${i + 1}: tiêu đề`);
    const speechText = str(obj(s.speech).text, 6000, `Đề "${title}": bản đọc`, false);
    const questions: Question[] = arr(s.questions, 200, `Đề "${title}": câu hỏi`).map((qr, k) => {
      const q = obj(qr);
      const label = `Đề "${title}", câu ${k + 1}`;
      const options = arr(q.options, 6, `${label}: đáp án`).map((o) => str(o, 300, `${label}: đáp án`));
      if (options.length < 2) bad(`${label}: cần ít nhất 2 đáp án`);
      const answer = int(q.answer, 0, options.length - 1, `${label}: đáp án đúng`);
      return { id: id(q.id), q: str(q.q, 1000, `${label}: nội dung`), options, answer, explain: str(q.explain, 1000, `${label}: giải thích`, false) };
    });
    if (!questions.length) bad(`Đề "${title}" cần ít nhất 1 câu hỏi`);
    return {
      id: id(s.id), title, tag: str(s.tag, 30, "Nhãn", false) || undefined,
      passage: str(s.passage, 12000, `Đề "${title}": đoạn văn`, false) || undefined,
      speech: speechText ? { lang: str(obj(s.speech).lang, 12, "Ngôn ngữ", false) || "en-US", text: speechText } : undefined,
      questions,
    };
  });
}

export function normalizeWriting(raw: unknown): WritingTask[] {
  return arr(raw, 100, "Danh sách đề viết").map((r, i) => {
    const t = obj(r);
    return {
      id: id(t.id), title: str(t.title, 150, `Đề viết ${i + 1}: tiêu đề`), tag: str(t.tag, 30, "Nhãn", false) || undefined,
      minWords: int(t.minWords, 0, 5000, "Số từ tối thiểu"), minutes: int(t.minutes, 1, 300, "Thời gian"),
      prompt: str(t.prompt, 4000, `Đề viết ${i + 1}: đề bài`),
      tips: arr(t.tips ?? [], 20, "Gợi ý").map((x) => str(x, 300, "Gợi ý", false)).filter(Boolean),
    };
  });
}

export function normalizeSpeaking(raw: unknown): SpeakingTask[] {
  return arr(raw, 100, "Danh sách đề nói").map((r, i) => {
    const t = obj(r);
    return {
      id: id(t.id), title: str(t.title, 150, `Đề nói ${i + 1}: tiêu đề`), prompt: str(t.prompt, 4000, `Đề nói ${i + 1}: đề bài`),
      prepSeconds: int(t.prepSeconds, 0, 600, "Thời gian chuẩn bị"), speakSeconds: int(t.speakSeconds, 10, 900, "Thời gian nói"),
      points: arr(t.points ?? [], 20, "Ý gợi ý").map((x) => str(x, 300, "Ý gợi ý", false)).filter(Boolean),
    };
  });
}

export function normalizeCards(raw: unknown): FlashCard[] {
  return arr(raw, 2000, "Danh sách thẻ").map((r, i) => {
    const c = obj(r);
    return {
      id: id(c.id), front: str(c.front, 300, `Thẻ ${i + 1}: mặt trước`), back: str(c.back, 600, `Thẻ ${i + 1}: mặt sau`),
      hint: str(c.hint, 200, "Gợi ý", false) || undefined, example: str(c.example, 400, "Ví dụ", false) || undefined, tag: str(c.tag, 30, "Nhãn", false) || undefined,
    };
  });
}

export const KINDS = ["quiz", "writing", "speaking", "flashcards"] as const;
export type Kind = (typeof KINDS)[number];
export const isKind = (v: unknown): v is Kind => (KINDS as readonly string[]).includes(v as string);

export function normalizeContent(kind: Kind, raw: unknown): unknown[] {
  switch (kind) {
    case "quiz": return normalizeQuiz(raw);
    case "writing": return normalizeWriting(raw);
    case "speaking": return normalizeSpeaking(raw);
    case "flashcards": return normalizeCards(raw);
  }
}

export function normalizeGrading(raw: unknown): Grading {
  const g = obj(raw);
  const scale = Number(g.scale), step = Number(g.step);
  if (!(scale > 0 && scale <= 1000)) bad("Thang điểm không hợp lệ");
  if (!(step > 0 && step <= scale)) bad("Bước làm tròn không hợp lệ");
  const levels = arr(g.levels ?? [], 12, "Bậc năng lực").map((l) => {
    const o = obj(l); const min = Number(o.min);
    if (!Number.isFinite(min) || min < 0 || min > scale) bad("Ngưỡng điểm của bậc không hợp lệ");
    return { min, label: str(o.label, 40, "Tên bậc") };
  }).sort((a, b) => a.min - b.min);
  return { scale, step, levels, belowLabel: str(g.belowLabel, 40, "Nhãn dưới ngưỡng", false) || "Chưa đạt" };
}

export const color = (v: unknown, fallback = "#1945a6") => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);
