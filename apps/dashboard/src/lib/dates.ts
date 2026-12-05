const TZ = "Asia/Ho_Chi_Minh";

/** Ngày (YYYY-MM-DD) theo giờ Việt Nam. */
export function vnDay(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** 00:00 giờ Việt Nam của một ngày YYYY-MM-DD, dạng UTC. */
export function vnStart(day: string): Date {
  return new Date(`${day}T00:00:00+07:00`);
}

export function addDays(day: string, n: number): string {
  return vnDay(new Date(vnStart(day).getTime() + n * 86_400_000 + 12 * 3_600_000));
}

export function fmtDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${d}/${m}`;
}

export function fmtDateTime(d: Date): string {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
}

export function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}
