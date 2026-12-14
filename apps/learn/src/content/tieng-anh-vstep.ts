/** Môn Tiếng Anh theo cấu trúc VSTEP: đề thi thử đủ Nghe (3 phần) + Đọc (4 bài dài), cùng kho luyện tập, ngữ pháp, từ vựng, viết và nói. */
import type { Subject } from "./types";
import { examListening } from "./vstep/exam-listening";
import { examReading } from "./vstep/exam-reading";
import { grammarSets, vocab } from "./vstep/language";
import { practiceListening } from "./vstep/practice-listening";
import { practiceReading } from "./vstep/practice-reading";
import { speakingTasks, writingTasks } from "./vstep/productive";

export const tiengAnhVstep: Subject = {
  slug: "tieng-anh-vstep",
  name: "Tiếng Anh VSTEP",
  tagline: "Luyện thi VSTEP B1–C1: nghe, đọc, viết, nói, ngữ pháp và từ vựng, kèm đề thi thử đủ thời lượng.",
  color: "#0f766e",
  grading: {
    scale: 10, step: 0.5, belowLabel: "Chưa đạt B1",
    levels: [{ min: 4, label: "B1" }, { min: 6, label: "B2" }, { min: 8.5, label: "C1" }],
  },
  exam: { minutes: 100, modules: ["de-thi-nghe", "de-thi-doc"] },
  modules: [
    { kind: "quiz", slug: "de-thi-nghe", title: "Đề thi thử · Nghe", desc: "Đủ 3 phần của bài nghe VSTEP (35 câu). Dùng trong phòng thi thử.", color: "#1945a6", sets: examListening },
    { kind: "quiz", slug: "de-thi-doc", title: "Đề thi thử · Đọc", desc: "4 bài đọc dài, 40 câu như đề VSTEP. Dùng trong phòng thi thử.", color: "#6b39ff", sets: examReading },
    { kind: "quiz", slug: "luyen-nghe", title: "Luyện nghe", desc: "Kho bài nghe B1–C1 theo từng chủ đề, mỗi bài 5 câu.", color: "#2563eb", sets: practiceListening },
    { kind: "quiz", slug: "luyen-doc", title: "Luyện đọc", desc: "Kho bài đọc dài B1–C1, mỗi bài 6 câu có giải thích.", color: "#7c3aed", sets: practiceReading },
    { kind: "writing", slug: "viet", title: "Viết", desc: "Task 1 (thư/email) và Task 2 (bài luận) có đếm từ và đồng hồ.", color: "#b75000", tasks: writingTasks },
    { kind: "speaking", slug: "noi", title: "Nói", desc: "3 phần thi nói VSTEP: tương tác xã hội, thảo luận giải pháp, phát triển chủ đề.", color: "#bf000f", tasks: speakingTasks },
    { kind: "quiz", slug: "ngu-phap", title: "Ngữ pháp và từ vựng", desc: "8 đề theo chủ điểm, mỗi đề 12 câu.", color: "#0a3e4b", sets: grammarSets },
    { kind: "flashcards", slug: "tu-vung", title: "Từ vựng học thuật", desc: "120 từ B1–C1 hay gặp trong đề, có phát âm và ví dụ.", color: "#0f766e", speakLang: "en-US", cards: vocab },
  ],
};
