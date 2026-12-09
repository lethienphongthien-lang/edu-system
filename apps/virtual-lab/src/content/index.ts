import { BIOLOGY } from "./biology";
import { BIOLOGY_MORE } from "./biology-more";
import { CHEMISTRY_MORE } from "./chemistry-more";
import { PHYSICS_MORE } from "./physics-more";
import { CHEMISTRY } from "./chemistry";
import { PHYSICS } from "./physics";
import type { ExpContent } from "./types";

// Câu ví dụ trong dữ liệu viết dạng b(câu tiếng Anh, bản dịch tiếng Việt); chuẩn hóa về {en, vi}.
const fixExamples = (c: ExpContent): ExpContent => ({ ...c, vocab: c.vocab.map((v) => ({ ...v, ex: { en: v.ex.vi, vi: v.ex.en } })) });

export const CONTENT: ExpContent[] = [...PHYSICS, ...PHYSICS_MORE, ...CHEMISTRY, ...CHEMISTRY_MORE, ...BIOLOGY, ...BIOLOGY_MORE].map(fixExamples);
export const contentOf = (id: string) => CONTENT.find((c) => c.id === id)!;
