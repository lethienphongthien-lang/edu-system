/** Các hàm tính thuần cho thí nghiệm vật lý bổ sung. */
const RAD = Math.PI / 180;

/** Mặt phẳng nghiêng: gia tốc dọc mặt phẳng (m/s²). Nếu ma sát nghỉ giữ được vật thì a = 0. */
export function inclineAccel(thetaDeg: number, mu: number, g = 9.8): number {
  const th = thetaDeg * RAD;
  const a = g * (Math.sin(th) - mu * Math.cos(th));
  return a > 0 ? a : 0;
}

/** Định luật II Newton trên mặt ngang có ma sát (hệ số mu): a = (F − μmg)/m, không âm. */
export function pullAccel(force: number, mass: number, mu: number, g = 9.8): number {
  const net = force - mu * mass * g;
  return net > 0 ? net / mass : 0;
}

/** Va chạm xuyên tâm 1D với hệ số hồi phục e (1 = đàn hồi, 0 = mềm). */
export function collide1D(m1: number, m2: number, v1: number, v2: number, e: number): [number, number] {
  const p = m1 * v1 + m2 * v2;
  const M = m1 + m2;
  return [(p + m2 * e * (v2 - v1)) / M, (p + m1 * e * (v1 - v2)) / M];
}
export const momentum = (m1: number, m2: number, v1: number, v2: number) => m1 * v1 + m2 * v2;
export const kinetic = (m1: number, m2: number, v1: number, v2: number) => 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;

/** Sóng trên dây: v = √(T/μ), λ = v/f. */
export const stringWaveSpeed = (tension: number, linearDensity: number) => Math.sqrt(tension / linearDensity);
export const wavelength = (v: number, f: number) => v / f;

/** Định luật Snell. Trả về góc khúc xạ (độ) hoặc null nếu phản xạ toàn phần. */
export function snell(n1: number, n2: number, theta1Deg: number): number | null {
  const s = (n1 * Math.sin(theta1Deg * RAD)) / n2;
  return s > 1 ? null : Math.asin(s) / RAD;
}
/** Góc tới hạn (độ) khi đi từ n1 sang n2; null nếu n1 <= n2. */
export const criticalAngle = (n1: number, n2: number): number | null => (n1 > n2 ? Math.asin(n2 / n1) / RAD : null);

/** Thấu kính hội tụ: trả về khoảng cách ảnh d' (âm nếu ảnh ảo) và độ phóng đại m (âm nếu ảnh ngược). d = f: ảnh ở vô cực. */
export function lensImage(f: number, d: number): { dp: number; m: number; real: boolean } | null {
  if (Math.abs(d - f) < 1e-9) return null;
  const dp = (f * d) / (d - f);
  return { dp, m: -dp / d, real: dp > 0 };
}

/** Con lắc lò xo: T = 2π√(m/k). */
export const springPeriod = (m: number, k: number) => 2 * Math.PI * Math.sqrt(m / k);
/** Định luật Hooke: độ giãn tĩnh Δx = mg/k. */
export const springStretch = (m: number, k: number, g = 9.8) => (m * g) / k;
