/** Chấm điểm chung cho mọi môn: thang điểm, làm tròn và bậc năng lực do từng môn khai báo. */

export type Grading = {
  scale: number;            // điểm tối đa, ví dụ 10
  step: number;             // làm tròn theo bước, ví dụ 0.5
  levels: { min: number; label: string }[]; // sắp tăng dần theo min
  belowLabel: string;       // nhãn khi thấp hơn mọi bậc
};

export function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

export function scoreFromCorrect(correct: number, total: number, g: Pick<Grading, "scale" | "step">): number {
  if (total <= 0) return 0;
  if (correct >= total) return g.scale;
  return Math.min(g.scale, roundTo((correct / total) * g.scale, g.step));
}

export function overall(scores: Array<number | null | undefined>, step: number): number | null {
  const v = scores.filter((s): s is number => typeof s === "number");
  if (!v.length) return null;
  return roundTo(v.reduce((a, b) => a + b, 0) / v.length, step);
}

export function levelOf(score: number, g: Grading): string {
  let label = g.belowLabel;
  for (const l of g.levels) if (score >= l.min) label = l.label;
  return label;
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
