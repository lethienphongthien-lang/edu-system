const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const scoreFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 });

export const formatDate = (date: Date) => dateFormat.format(date);
export const formatScore = (score: number) => scoreFormat.format(score);

export function searchKey(value: string) {
  return value.toLocaleLowerCase("vi-VN").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}
