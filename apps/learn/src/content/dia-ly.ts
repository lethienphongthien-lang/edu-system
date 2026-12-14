import type { Subject } from "./types";

export const diaLy: Subject = {
  slug: "dia-ly",
  name: "Địa lý",
  tagline: "Địa lý Việt Nam và thế giới: thủ đô, châu lục, đại dương.",
  color: "#0a3e4b",
  grading: { scale: 10, step: 0.25, belowLabel: "Cần cố gắng", levels: [{ min: 5, label: "Trung bình" }, { min: 6.5, label: "Khá" }, { min: 8, label: "Giỏi" }] },
  exam: { minutes: 15, modules: ["trac-nghiem"] },
  modules: [
    { kind: "flashcards", slug: "thu-do", title: "Thủ đô các nước", desc: "Ghi nhớ thủ đô của các quốc gia.", color: "#0a3e4b",
      cards: [
        { id: "d1", front: "Pháp", back: "Paris" }, { id: "d2", front: "Nhật Bản", back: "Tokyo" },
        { id: "d3", front: "Thái Lan", back: "Bangkok" }, { id: "d4", front: "Úc", back: "Canberra" },
        { id: "d5", front: "Canada", back: "Ottawa" }, { id: "d6", front: "Brazil", back: "Brasília" },
        { id: "d7", front: "Ai Cập", back: "Cairo" }, { id: "d8", front: "Hàn Quốc", back: "Seoul" },
      ] },
    { kind: "quiz", slug: "trac-nghiem", title: "Trắc nghiệm địa lý", desc: "Kiến thức địa lý cơ bản.", color: "#1945a6",
      sets: [{ id: "dq1", title: "Địa lý cơ bản", tag: "Cơ bản", questions: [
        { id: "dq1-1", q: "Thủ đô của Việt Nam là", options: ["Huế", "Hà Nội", "Đà Nẵng", "TP. Hồ Chí Minh"], answer: 1, explain: "Hà Nội là thủ đô của nước ta." },
        { id: "dq1-2", q: "Đỉnh núi cao nhất Việt Nam là", options: ["Phan Xi Păng (Fansipan)", "Bà Đen", "Ngọc Linh", "Lang Biang"], answer: 0, explain: "Fansipan cao khoảng 3.143 m." },
        { id: "dq1-3", q: "Đồng bằng lớn nhất Việt Nam là", options: ["Đồng bằng sông Hồng", "Đồng bằng sông Cửu Long", "Đồng bằng duyên hải miền Trung", "Đồng bằng Thanh Hoá"], answer: 1, explain: "Đồng bằng sông Cửu Long có diện tích lớn nhất." },
        { id: "dq1-4", q: "Quốc gia có diện tích lớn nhất thế giới là", options: ["Canada", "Trung Quốc", "Hoa Kỳ", "Liên bang Nga"], answer: 3, explain: "Nga rộng hơn 17 triệu km²." },
        { id: "dq1-5", q: "Đại dương lớn nhất thế giới là", options: ["Đại Tây Dương", "Ấn Độ Dương", "Thái Bình Dương", "Bắc Băng Dương"], answer: 2, explain: "Thái Bình Dương chiếm gần một nửa diện tích đại dương." },
        { id: "dq1-6", q: "Châu lục có số dân đông nhất là", options: ["Châu Phi", "Châu Á", "Châu Âu", "Châu Mỹ"], answer: 1, explain: "Châu Á có hơn 4,5 tỷ người." },
        { id: "dq1-7", q: "Đường xích đạo chia Trái Đất thành", options: ["Đông bán cầu và Tây bán cầu", "Bắc bán cầu và Nam bán cầu", "Hai nửa lục địa và đại dương", "Hai nửa nóng và lạnh"], answer: 1, explain: "Xích đạo ở vĩ độ 0°." },
        { id: "dq1-8", q: "Biển Đông nằm ở phía nào của lãnh thổ đất liền Việt Nam?", options: ["Bắc", "Tây", "Đông", "Nam"], answer: 2, explain: "Biển Đông ở phía Đông và Nam." },
      ] }] },
  ],
};
