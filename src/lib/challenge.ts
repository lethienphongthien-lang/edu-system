import { toDateInput } from "@/utils";

export const CHALLENGE_PATH = "/tro-choi/thu-thach-7-ngay";
export const CHALLENGE_DAYS = 7;
export const CHALLENGE_QUESTION_EXAMPLES = [
  "Đoàn TNCS Hồ Chí Minh được thành lập vào ngày, tháng, năm nào?",
  "Huy hiệu Đoàn có hình ảnh gì ở trung tâm?",
  "Bài Đoàn ca có tên là gì?",
  "Tháng Thanh niên được tổ chức vào tháng mấy?",
  "Hoạt động nào thường gắn với phong trào Ngày Chủ nhật xanh?",
  "Người đứng đầu Ban Chấp hành Chi đoàn được gọi là gì?",
  "Nếu lớp tổ chức một việc tốt trong tuần, cô trò sẽ chọn việc gì và vì sao?",
];

export function challengeDay(startsOn: Date, now = new Date()) {
  return 1 + (Date.parse(toDateInput(now)) - startsOn.getTime()) / 86_400_000;
}
