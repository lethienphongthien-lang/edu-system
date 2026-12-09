/** Các mô hình tính toán thuần, không phụ thuộc giao diện. */

// ---- Vật lý: ném xiên (bỏ qua sức cản không khí) ----
export interface Flight {
  time: number;
  range: number;
  maxHeight: number;
  vx: number;
  vy: number;
}

export function flight(v0: number, angleDeg: number, h0: number, g: number): Flight {
  const th = (angleDeg * Math.PI) / 180;
  const vx = v0 * Math.cos(th);
  const vy = v0 * Math.sin(th);
  const time = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  return { time, range: vx * time, maxHeight: h0 + (vy * vy) / (2 * g), vx, vy };
}

export function positionAt(f: Flight, h0: number, g: number, t: number): [number, number] {
  return [f.vx * t, Math.max(0, h0 + f.vy * t - 0.5 * g * t * t)];
}

// ---- Hóa học: chuẩn độ axit mạnh bằng bazơ mạnh ----
const KW = 1e-14;

/** pH khi thêm vBase mL bazơ (mol/L) vào vAcid mL axit (mol/L). */
export function titrationPh(cAcid: number, vAcid: number, cBase: number, vBase: number): number {
  const total = (vAcid + vBase) / 1000;
  const net = (cAcid * vAcid - cBase * vBase) / 1000 / total; // [H+] dư (âm nếu dư OH-)
  const h = (net + Math.sqrt(net * net + 4 * KW)) / 2;
  return -Math.log10(h);
}

export function equivalenceVolume(cAcid: number, vAcid: number, cBase: number): number {
  return (cAcid * vAcid) / cBase;
}

export interface Indicator {
  name: string;
  low: number;
  high: number;
  acid: string;
  base: string;
}

export const INDICATORS: Indicator[] = [
  { name: "Phenolphtalein", low: 8.2, high: 10, acid: "#bae6fd", base: "#ec4899" },
  { name: "Metyl da cam", low: 3.1, high: 4.4, acid: "#ef4444", base: "#facc15" },
  { name: "Quỳ tím", low: 5, high: 8, acid: "#ef4444", base: "#6366f1" },
];

function mix(a: string, b: string, t: number): string {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [pa, pb] = [p(a), p(b)];
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

export function indicatorColor(ind: Indicator, ph: number): string {
  const t = Math.min(1, Math.max(0, (ph - ind.low) / (ind.high - ind.low)));
  return mix(ind.acid, ind.base, t);
}

// ---- Sinh học: mô hình mồi - thú săn mồi (Lotka-Volterra) ----
export interface LvParams {
  a: number; // tốc độ sinh sản của mồi
  b: number; // tốc độ bị bắt
  c: number; // tốc độ chết của thú săn mồi
  d: number; // hiệu suất chuyển mồi thành thú săn mồi
  prey0: number;
  pred0: number;
}

export function equilibrium(p: LvParams): { prey: number; pred: number } {
  return { prey: p.c / p.d, pred: p.a / p.b };
}

export function simulateLv(p: LvParams, tMax: number, dt = 0.02): { prey: [number, number][]; pred: [number, number][] } {
  const f = (x: number, y: number): [number, number] => [p.a * x - p.b * x * y, p.d * x * y - p.c * y];
  let x = p.prey0;
  let y = p.pred0;
  const prey: [number, number][] = [];
  const pred: [number, number][] = [];
  const every = Math.max(1, Math.round(0.2 / dt));
  const steps = Math.round(tMax / dt);
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) {
      prey.push([i * dt, x]);
      pred.push([i * dt, y]);
    }
    const [k1x, k1y] = f(x, y);
    const [k2x, k2y] = f(x + (dt / 2) * k1x, y + (dt / 2) * k1y);
    const [k3x, k3y] = f(x + (dt / 2) * k2x, y + (dt / 2) * k2y);
    const [k4x, k4y] = f(x + dt * k3x, y + dt * k3y);
    x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
  }
  return { prey, pred };
}

// ---- Vật lý: con lắc đơn ----
/** Chu kỳ chính xác (tích phân elliptic loại 1, tính bằng trung bình số học - hình học). */
export function pendulumPeriod(length: number, amplitudeDeg: number, g: number): number {
  const k = Math.sin((amplitudeDeg * Math.PI) / 360);
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return 4 * Math.sqrt(length / g) * (Math.PI / (2 * a));
}

// ---- Vật lý: mạch điện ----
export interface Circuit {
  req: number;
  current: number;
  i1: number;
  i2: number;
  u1: number;
  u2: number;
}

export function circuit(v: number, r1: number, r2: number, mode: "series" | "parallel"): Circuit {
  if (mode === "series") {
    const req = r1 + r2;
    const current = v / req;
    return { req, current, i1: current, i2: current, u1: current * r1, u2: current * r2 };
  }
  const req = (r1 * r2) / (r1 + r2);
  return { req, current: v / req, i1: v / r1, i2: v / r2, u1: v, u2: v };
}

// ---- Sinh học: chọn lọc tự nhiên (bướm đêm) ----
/** bg: 0 = nền sáng, 1 = nền sẫm. s: sức ép của kẻ săn mồi (0..1). Trả tần số bướm sẫm sau mỗi thế hệ. */
export function selectionRun(p0: number, bg: number, s: number, generations: number): [number, number][] {
  const out: [number, number][] = [[0, p0]];
  let p = p0;
  for (let g = 1; g <= generations; g++) {
    const dark = 1 - s * (1 - bg);
    const light = 1 - s * bg;
    p = (p * dark) / (p * dark + (1 - p) * light);
    out.push([g, p]);
  }
  return out;
}

// ---- Sinh học: lai một cặp tính trạng (Mendel) ----
/** Số alen trội A của bố/mẹ: 0 (aa), 1 (Aa), 2 (AA). */
export function cross(a1: number, a2: number) {
  const p1 = a1 / 2;
  const p2 = a2 / 2;
  const AA = p1 * p2;
  const aa = (1 - p1) * (1 - p2);
  return { AA, Aa: 1 - AA - aa, aa, dominant: 1 - aa };
}

export const genotypeName = (a: number) => (a === 2 ? "AA" : a === 1 ? "Aa" : "aa");
