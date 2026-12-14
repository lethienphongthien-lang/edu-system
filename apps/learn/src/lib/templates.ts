import { extraModules } from "@/content/bo-sung";
import type { Subject } from "@/content/types";
import { diaLy } from "@/content/dia-ly";
import { lichSu } from "@/content/lich-su";
import { nguVan } from "@/content/ngu-van";
import { tiengAnh } from "@/content/tieng-anh";
import { tiengAnhVstep } from "@/content/tieng-anh-vstep";
import { toan } from "@/content/toan";

export type Template = { key: string; label: string; desc: string; emoji: string; subject: Subject | null };

/** Mẫu để giáo viên bắt đầu nhanh. Thêm mẫu mới: tạo content/<mon>.ts rồi thêm vào đây. */
const templates: Template[] = [
  { key: "blank", label: "Môn trống", desc: "Tự tạo từ đầu, thêm mô-đun tuỳ ý.", emoji: "✨", subject: null },
  { key: "tieng-anh", label: "Tiếng Anh", desc: "Nghe, đọc, nói, viết, từ vựng và bài vận dụng B1–B2.", emoji: "🔤", subject: tiengAnh },
  { key: "tieng-anh-vstep", label: "Tiếng Anh VSTEP", desc: "Đề thi thử Nghe + Đọc đủ thời lượng, kho luyện nghe/đọc, viết, nói, ngữ pháp và từ vựng.", emoji: "🎓", subject: tiengAnhVstep },
  { key: "toan", label: "Toán", desc: "Công thức, đại số, hình học và xác suất.", emoji: "➗", subject: toan },
  { key: "ngu-van", label: "Ngữ văn", desc: "Tác phẩm, đọc hiểu, tiếng Việt và luyện viết.", emoji: "📖", subject: nguVan },
  { key: "dia-ly", label: "Địa lý", desc: "Thủ đô, kỹ năng bản đồ và đọc số liệu.", emoji: "🌏", subject: diaLy },
  { key: "lich-su", label: "Lịch sử", desc: "Mốc sự kiện, các triều đại và lịch sử Việt Nam hiện đại.", emoji: "🏛️", subject: lichSu },
];
export const TEMPLATES = templates.map((template): Template => {
  const subject = template.subject;
  if (!subject) return template;
  const extra = extraModules[template.key] ?? [];
  const exam = subject.exam && !template.key.startsWith("tieng-anh")
    ? { ...subject.exam, modules: [...subject.exam.modules, ...extra.filter((m) => m.kind === "quiz").map((m) => m.slug)] }
    : subject.exam;
  return { ...template, subject: { ...subject, modules: [...subject.modules, ...extra], exam } };
});

export const DEFAULT_GRADING = { scale: 10, step: 0.5, belowLabel: "Chưa đạt", levels: [{ min: 5, label: "Đạt" }, { min: 8, label: "Giỏi" }] };
