import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, GraduationCap, Layers3, Timer, Users } from "lucide-react";
import { getViewer } from "@/lib/auth";
import { TEMPLATES } from "@/lib/templates";

const workflows = [
  { icon: BookOpen, title: "Soạn nội dung", text: "Bắt đầu với môn mẫu, rồi sửa câu hỏi, flashcard và đề viết theo lớp của bạn." },
  { icon: Users, title: "Mời cả lớp", text: "Cấp tài khoản cá nhân hoặc chiếu mã QR để học sinh tham gia ngay." },
  { icon: Timer, title: "Tổ chức thi thử", text: "Chọn nội dung, đặt thời gian và để hệ thống chấm phần trắc nghiệm." },
  { icon: ClipboardCheck, title: "Theo dõi kết quả", text: "Xem bảng điểm, xuất báo cáo và gửi nhận xét cho từng bài viết." },
];

export default async function Home() {
  const viewer = await getViewer();
  return (
    <main>
      <section className="learn-hero">
        <div className="learn-hero-inner">
          <div className="learn-hero-copy">
            <h1>Một nơi để dạy,<br />học và thi thử</h1>
            <p>Soạn học liệu, tổ chức lớp và theo dõi tiến độ. Học sinh có thể luyện từng chủ đề, thi thử tính giờ và xem lại kết quả sau khi nộp.</p>
            <div className="vx-row">
              {viewer
                ? <Link className="vx-btn" href={viewer.kind === "teacher" ? "/gv" : "/hoc"}>Vào Edu Learn <ArrowRight size={17} /></Link>
                : <><Link className="vx-btn" href="/dang-ky">Tạo tài khoản giáo viên <ArrowRight size={17} /></Link><Link className="vx-btn ghost" href="/hoc-sinh">Tôi là học sinh</Link></>}
            </div>
          </div>
          <div className="learn-hero-subjects">
            <h2><Layers3 size={23} /> Thư viện môn mẫu</h2>
            {TEMPLATES.filter((t) => t.subject).map((t) => (
              <div key={t.key} className="learn-hero-subject">
                <span aria-hidden>{t.emoji}</span>
                <div><strong>{t.label}</strong><small>{t.desc}</small></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="learn-home-flow">
        <h2><GraduationCap size={23} /> Quy trình dạy và học</h2>
        <div className="learn-flow-grid">
          {workflows.map(({ icon: Icon, title, text }) => <article key={title} className="vx-tile"><Icon size={22} /><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>
    </main>
  );
}
