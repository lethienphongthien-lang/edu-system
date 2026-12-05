import "server-only";
import type { Bar } from "@/components/ui";

export type { Bar };

export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
export const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);

/** Gom giá trị theo khóa rồi sắp xếp giảm dần thành danh sách thanh. */
export function tally(items: string[], top = 10, hint?: string): Bar[] {
  const m = new Map<string, number>();
  for (const k of items) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m.entries()].map(([label, value]) => ({ label, value, hint })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "vi")).slice(0, top);
}

export function addToSet<K, V>(m: Map<K, Set<V>>, k: K, v: V) {
  if (!m.has(k)) m.set(k, new Set());
  m.get(k)!.add(v);
}

export const SCORE_BANDS = [
  { label: "Dưới 3.5", gte: 0, lt: 3.5 },
  { label: "3.5 – dưới 5", gte: 3.5, lt: 5 },
  { label: "5 – dưới 6.5", gte: 5, lt: 6.5 },
  { label: "6.5 – dưới 8", gte: 6.5, lt: 8 },
  { label: "Từ 8 trở lên", gte: 8, lt: 11 },
];
export function bandCounts(values: number[]): Bar[] {
  return SCORE_BANDS.map((b) => ({ label: b.label, value: values.filter((v) => v >= b.gte && v < b.lt).length }));
}
