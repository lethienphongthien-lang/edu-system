import type { Subject } from "./types";

export const toan: Subject = {
  slug: "toan",
  name: "Toán",
  tagline: "Công thức và bài tập đại số, hình học cơ bản.",
  color: "#6b39ff",
  grading: { scale: 10, step: 0.25, belowLabel: "Cần cố gắng", levels: [{ min: 5, label: "Trung bình" }, { min: 6.5, label: "Khá" }, { min: 8, label: "Giỏi" }] },
  exam: { minutes: 15, modules: ["bai-tap"] },
  modules: [
    { kind: "flashcards", slug: "cong-thuc", title: "Công thức cần nhớ", desc: "Ôn nhanh các công thức quan trọng.", color: "#6b39ff",
      cards: [
        { id: "t1", front: "Diện tích hình tròn", back: "S = π × r²" },
        { id: "t2", front: "Chu vi hình tròn", back: "C = 2 × π × r" },
        { id: "t3", front: "Định lý Pythagore", back: "a² + b² = c² (c là cạnh huyền)" },
        { id: "t4", front: "Diện tích tam giác", back: "S = ½ × đáy × chiều cao" },
        { id: "t5", front: "Thể tích hình hộp chữ nhật", back: "V = dài × rộng × cao" },
        { id: "t6", front: "(a + b)²", back: "a² + 2ab + b²" },
        { id: "t7", front: "(a − b)²", back: "a² − 2ab + b²" },
        { id: "t8", front: "a² − b²", back: "(a − b)(a + b)" },
      ] },
    { kind: "quiz", slug: "bai-tap", title: "Bài tập trắc nghiệm", desc: "Đại số và hình học cơ bản.", color: "#1945a6",
      sets: [{ id: "tq1", title: "Đại số và hình học cơ bản", tag: "Cơ bản", questions: [
        { id: "tq1-1", q: "Giá trị của 3² + 4² là", options: ["7", "12", "25", "49"], answer: 2, explain: "9 + 16 = 25." },
        { id: "tq1-2", q: "Nghiệm của phương trình 2x + 6 = 0 là", options: ["x = 3", "x = −3", "x = 6", "x = −6"], answer: 1, explain: "2x = −6 nên x = −3." },
        { id: "tq1-3", q: "Tam giác vuông có hai cạnh góc vuông 6 và 8. Cạnh huyền bằng", options: ["10", "12", "14", "48"], answer: 0, explain: "√(6² + 8²) = √100 = 10." },
        { id: "tq1-4", q: "Diện tích hình tròn bán kính 3 (lấy π = 3,14) là", options: ["9,42", "18,84", "28,26", "37,68"], answer: 2, explain: "S = 3,14 × 3² = 28,26." },
        { id: "tq1-5", q: "√144 bằng", options: ["11", "12", "13", "14"], answer: 1, explain: "12 × 12 = 144." },
        { id: "tq1-6", q: "Tổng ba góc trong một tam giác bằng", options: ["90°", "180°", "270°", "360°"], answer: 1, explain: "Tính chất cơ bản của tam giác." },
        { id: "tq1-7", q: "Bất phương trình x − 5 > 2 có nghiệm", options: ["x > 3", "x < 7", "x > 7", "x < 3"], answer: 2, explain: "Chuyển vế: x > 2 + 5 = 7." },
        { id: "tq1-8", q: "Chu vi hình chữ nhật có chiều dài 8 và chiều rộng 5 là", options: ["13", "26", "40", "80"], answer: 1, explain: "(8 + 5) × 2 = 26." },
      ] }] },
  ],
};
