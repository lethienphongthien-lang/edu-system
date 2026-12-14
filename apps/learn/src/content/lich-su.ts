import type { Subject } from "./types";

/** Môn mẫu thứ hai, để minh hoạ việc mở rộng sang môn khác: chỉ cần khai báo nội dung. */
export const lichSu: Subject = {
  slug: "lich-su",
  name: "Lịch sử Việt Nam",
  tagline: "Ôn tập các mốc lịch sử bằng trắc nghiệm và flashcard.",
  color: "#9f2d00",
  grading: { scale: 10, step: 0.5, belowLabel: "Cần cố gắng", levels: [{ min: 5, label: "Đạt" }, { min: 7, label: "Khá" }, { min: 8.5, label: "Giỏi" }] },
  exam: { minutes: 15, modules: ["trac-nghiem"] },
  modules: [
    { kind: "flashcards", slug: "moc-su-kien", title: "Mốc sự kiện", desc: "Ghi nhớ năm và sự kiện quan trọng.", color: "#0a3e4b",
      cards: [
        { id: "h1", front: "938", back: "Ngô Quyền đại thắng quân Nam Hán trên sông Bạch Đằng" },
        { id: "h2", front: "1010", back: "Lý Thái Tổ dời đô về Thăng Long" },
        { id: "h3", front: "1288", back: "Trần Hưng Đạo lãnh đạo trận Bạch Đằng lần ba" },
        { id: "h4", front: "1428", back: "Lê Lợi đại thắng quân Minh, lập nhà Hậu Lê" },
        { id: "h5", front: "1954", back: "Chiến thắng Điện Biên Phủ" },
        { id: "h6", front: "1975", back: "Giải phóng miền Nam, thống nhất đất nước" },
      ] },
    { kind: "quiz", slug: "trac-nghiem", title: "Trắc nghiệm", desc: "Bài kiểm tra ngắn về các triều đại và sự kiện.", color: "#1945a6",
      sets: [{ id: "q1", title: "Các triều đại phong kiến", tag: "Cơ bản", questions: [
        { id: "q1-1", q: "Kinh đô Thăng Long được Lý Thái Tổ chọn năm nào?", options: ["938", "1010", "1076", "1288"], answer: 1, explain: "Năm 1010, Chiếu dời đô." },
        { id: "q1-2", q: "Ai là người lãnh đạo khởi nghĩa Lam Sơn?", options: ["Lý Thường Kiệt", "Quang Trung", "Lê Lợi", "Trần Quốc Tuấn"], answer: 2, explain: "Lê Lợi lãnh đạo khởi nghĩa Lam Sơn (1418–1427)." },
        { id: "q1-3", q: "Chiến thắng Điện Biên Phủ diễn ra năm nào?", options: ["1945", "1954", "1968", "1975"], answer: 1, explain: "Năm 1954." },
        { id: "q1-4", q: "Trận Bạch Đằng năm 938 do ai chỉ huy?", options: ["Ngô Quyền", "Đinh Bộ Lĩnh", "Lê Hoàn", "Hai Bà Trưng"], answer: 0, explain: "Ngô Quyền đánh bại quân Nam Hán." },
      ] }] },
  ],
};
