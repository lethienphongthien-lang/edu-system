import type { Subject } from "./types";

export const nguVan: Subject = {
  slug: "ngu-van",
  name: "Ngữ văn",
  tagline: "Tác giả – tác phẩm, biện pháp tu từ và luyện viết đoạn văn.",
  color: "#b75000",
  grading: { scale: 10, step: 0.25, belowLabel: "Cần cố gắng", levels: [{ min: 5, label: "Trung bình" }, { min: 6.5, label: "Khá" }, { min: 8, label: "Giỏi" }] },
  exam: { minutes: 15, modules: ["tac-pham"] },
  modules: [
    { kind: "flashcards", slug: "tu-tu", title: "Biện pháp tu từ", desc: "Nhớ định nghĩa các biện pháp tu từ thường gặp.", color: "#0a3e4b",
      cards: [
        { id: "v1", front: "So sánh", back: "Đối chiếu sự vật, hiện tượng này với sự vật, hiện tượng khác có nét tương đồng.", example: "Trẻ em như búp trên cành." },
        { id: "v2", front: "Nhân hoá", back: "Gán cho vật, cây cối, con vật những đặc điểm của con người.", example: "Chú mèo đang suy nghĩ." },
        { id: "v3", front: "Ẩn dụ", back: "Gọi tên sự vật, hiện tượng này bằng tên sự vật, hiện tượng khác có nét tương đồng (không dùng từ so sánh).", example: "Một ngọn lửa ấm áp trong tim." },
        { id: "v4", front: "Hoán dụ", back: "Gọi tên sự vật bằng tên của sự vật khác có quan hệ gần gũi.", example: "Áo chàm đưa buổi phân li." },
        { id: "v5", front: "Điệp ngữ", back: "Lặp lại từ ngữ hoặc cả câu để nhấn mạnh, tạo nhịp điệu." },
        { id: "v6", front: "Nói quá", back: "Phóng đại mức độ, quy mô, tính chất của sự vật để nhấn mạnh, gây ấn tượng.", example: "Khỏe như voi." },
      ] },
    { kind: "quiz", slug: "tac-pham", title: "Tác giả – tác phẩm", desc: "Trắc nghiệm về các tác phẩm quen thuộc.", color: "#1945a6",
      sets: [{ id: "vq1", title: "Tác giả – tác phẩm", tag: "Cơ bản", questions: [
        { id: "vq1-1", q: "Tác giả của “Truyện Kiều” là", options: ["Nguyễn Trãi", "Nguyễn Du", "Hồ Xuân Hương", "Nguyễn Đình Chiểu"], answer: 1, explain: "Truyện Kiều là kiệt tác của đại thi hào Nguyễn Du." },
        { id: "vq1-2", q: "“Lão Hạc” là truyện ngắn của", options: ["Nam Cao", "Ngô Tất Tố", "Kim Lân", "Nguyên Hồng"], answer: 0, explain: "Nam Cao, nhà văn hiện thực tiêu biểu." },
        { id: "vq1-3", q: "Tác phẩm “Tắt đèn” do ai sáng tác?", options: ["Vũ Trọng Phụng", "Nam Cao", "Ngô Tất Tố", "Tô Hoài"], answer: 2, explain: "Tắt đèn của Ngô Tất Tố, viết về nông dân thời Pháp thuộc." },
        { id: "vq1-4", q: "“Bình Ngô đại cáo” được xem là bản tuyên ngôn độc lập thứ hai, tác giả là", options: ["Lý Thường Kiệt", "Trần Hưng Đạo", "Nguyễn Trãi", "Lê Thánh Tông"], answer: 2, explain: "Nguyễn Trãi viết sau chiến thắng quân Minh." },
        { id: "vq1-5", q: "Bài thơ “Đồng chí” là của", options: ["Tố Hữu", "Chính Hữu", "Phạm Tiến Duật", "Huy Cận"], answer: 1, explain: "Chính Hữu viết năm 1948." },
        { id: "vq1-6", q: "“Chiếc lược ngà” là truyện ngắn của", options: ["Nguyễn Quang Sáng", "Kim Lân", "Nguyễn Thành Long", "Lê Minh Khuê"], answer: 0, explain: "Nguyễn Quang Sáng viết về tình cha con trong chiến tranh." },
      ] }] },
    { kind: "writing", slug: "viet-van", title: "Luyện viết", desc: "Viết đoạn văn nghị luận ngắn.", color: "#b75000",
      tasks: [{ id: "vw1", title: "Đoạn văn về lòng biết ơn", tag: "Nghị luận", minWords: 150, minutes: 25,
        prompt: "Viết một đoạn văn (khoảng 200 chữ) trình bày suy nghĩ của em về ý nghĩa của lòng biết ơn trong cuộc sống.",
        tips: ["Câu mở đoạn nêu rõ vấn đề", "Giải thích lòng biết ơn là gì", "Nêu biểu hiện và dẫn chứng thực tế", "Câu kết khẳng định bài học nhận thức"] }] },
  ],
};
