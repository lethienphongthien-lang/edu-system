import type { B } from "../lib/lang";
import type { Subject } from "../types";

export interface Vocab {
  en: string;
  vi: string;
  ex: B; // câu ví dụ: en là câu tiếng Anh, vi là bản dịch
}
export interface Formula {
  expr: string;
  text: B;
}
export interface QuizItem {
  q: B;
  options: B[];
  answer: number;
  why: B;
}
export interface ExpContent {
  id: string;
  subject: Subject;
  title: B;
  summary: B;
  level: "Cơ bản" | "Trung bình";
  minutes: number;
  objectives: B[];
  prediction: { q: B; options: B[]; answer: number; explain: B };
  formulas: Formula[];
  insight?: B;
  applications: B[];
  vocab: Vocab[];
  quiz: QuizItem[];
}
