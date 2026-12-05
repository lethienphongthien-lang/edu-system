import "server-only";
import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/filters";
import { attendance } from "./attendance";
import { academics } from "./academics";
import { teachers } from "./teachers";
import { library } from "./library";
import { exams } from "./exams";
import { system } from "./system";
import { doan } from "./doan";
import { emulation } from "./emulation";
import { diary } from "./diary";
import { classWhere } from "@/lib/filters";

export type AlertItem = { tone: "bad" | "warn" | "info"; title: string; detail?: string; count: number; href: string };

export const ABSENT_DAYS_ALERT = 3; // số ngày vắng trong khoảng lọc thì cảnh báo

/** Nạp mọi mảng số liệu một lần (dùng cho trang Tổng quan và Cảnh báo) rồi suy ra danh sách cảnh báo. */
export async function overviewData(f: Filters) {
  const [att, acad, teach, lib, exam, sys, youth, emu, dia, summary] = await Promise.all([
    attendance(f), academics(f), teachers(f), library(f), exams(f), system(), doan(), emulation(f), diary(f, {}),
    Promise.all([
      prisma.schoolClass.count({ where: classWhere(f) }),
      prisma.studentClassEnrollment.count({ where: { academicYearId: f.yearId, schoolClass: classWhere(f) } }),
    ]),
  ]);
  const frequentAbsent = att.allStudents.filter((s) => s.dayCount >= ABSENT_DAYS_ALERT);
  const alerts: AlertItem[] = [];
  const add = (a: AlertItem) => { if (a.count > 0) alerts.push(a); };
  add({ tone: "bad", title: "Học sinh vắng nhiều ngày", detail: `Vắng từ ${ABSENT_DAYS_ALERT} ngày trở lên trong ${f.days} ngày gần nhất`, count: frequentAbsent.length, href: "/chuyen-can" });
  add({ tone: "bad", title: "Học sinh có điểm trung bình dưới 5.0", detail: "Cần theo dõi và hỗ trợ học tập", count: acad.atRisk.length, href: "/hoc-luc" });
  add({ tone: "warn", title: "Môn-lớp chưa có điểm nào", detail: "Giáo viên chưa nhập điểm trong học kỳ", count: acad.missing.length, href: "/hoc-luc" });
  add({ tone: "warn", title: "Tiết học chưa ghi sổ đầu bài", detail: `Các ngày trước trong ${f.days} ngày gần nhất`, count: dia.lowTeachers.reduce((n, t) => n + (t.total - t.logged), 0), href: "/so-dau-bai" });
  add({ tone: "warn", title: "Yêu cầu mở khóa điểm đang chờ duyệt", count: acad.unlockPending, href: "/hoc-luc" });
  add({ tone: "bad", title: "Sách mượn quá hạn trên 7 ngày", count: lib.overdueOver7, href: "/thu-vien" });
  add({ tone: "warn", title: "Sách mượn quá hạn", count: lib.overdue - lib.overdueOver7, href: "/thu-vien" });
  add({ tone: "bad", title: "Phòng thi thiếu giám thị", detail: "Cần ít nhất 2 giám thị mỗi phòng", count: exam.lacking.length, href: "/thi-cu" });
  add({ tone: "warn", title: "Lớp có nhiều tiết xếp loại Yếu", detail: "Từ 20% số tiết được xếp loại trở lên", count: emu.weak.filter((w) => w.weakRate >= 20 && w.n >= 5).length, href: "/thi-dua" });
  add({ tone: "bad", title: "Lỗi hệ thống chưa xử lý", count: sys.errorsOpen, href: "/he-thong" });
  add({ tone: "bad", title: "Công việc nền thất bại", count: sys.jobsFailed.length, href: "/he-thong" });
  add({ tone: "warn", title: "Sự cố đồng bộ trong 24 giờ", count: sys.syncCount24, href: "/he-thong" });
  add({ tone: "info", title: "Tài khoản đang bị khóa tạm", count: sys.locked, href: "/he-thong" });
  add({ tone: "info", title: "Yêu cầu tình nguyện chờ duyệt (Đoàn)", count: youth.volPending, href: "/doan" });
  add({ tone: "info", title: "Góp ý mới chưa xử lý (Đoàn)", count: youth.feedbackNew, href: "/doan" });
  const order = { bad: 0, warn: 1, info: 2 } as const;
  alerts.sort((a, b) => order[a.tone] - order[b.tone] || b.count - a.count);
  return { att, acad, teach, lib, exam, sys, youth, emu, dia, classes: summary[0], students: summary[1], alerts, frequentAbsent };
}
