/** Gói dịch vụ. Chỉnh giá/giới hạn tại đây. */
export type Limits = { subjects: number; classes: number; students: number };

export const FREE: Limits = { subjects: 1, classes: 1, students: 30 };
export const PRO: Limits = { subjects: 20, classes: 20, students: 1000 };

/** Giá theo số tháng (VND). */
export const PRICES: Record<number, number> = { 1: 99_000, 3: 270_000, 12: 200_000 };
export const MONTHS = Object.keys(PRICES).map(Number);

export const isPro = (proUntil: Date | null | undefined, now = new Date()) => !!proUntil && proUntil.getTime() > now.getTime();
export const limitsFor = (proUntil: Date | null | undefined, now = new Date()): Limits => (isPro(proUntil, now) ? PRO : FREE);

/** Gia hạn cộng dồn: còn hạn thì cộng tiếp vào ngày hết hạn, hết hạn thì tính từ bây giờ. */
export function extendUntil(current: Date | null | undefined, months: number, now = new Date()): Date {
  const from = current && current.getTime() > now.getTime() ? new Date(current) : new Date(now);
  from.setUTCMonth(from.getUTCMonth() + months);
  return from;
}

export const vnd = (n: number) => n.toLocaleString("vi-VN") + "₫";
