/** Hàm tính thuần cho 7 thí nghiệm sinh học bổ sung. */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Quang hợp ---------- */
export const PS = { lightK: 300, co2K: 250, tOpt: 30, tWidth: 14, pmax: 40 };
export const lightFactor = (light: number) => light / (light + PS.lightK);
export const co2Factor = (co2: number) => co2 / (co2 + PS.co2K);
export const tempFactor = (temp: number) => Math.exp(-(((temp - PS.tOpt) / PS.tWidth) ** 2));
/** Tốc độ quang hợp (µmol O₂ / m² / s) theo ánh sáng (lux/100), CO₂ (ppm), nhiệt độ (°C). */
export function photosynthesisRate(light: number, co2: number, temp: number) {
  return PS.pmax * lightFactor(light) * co2Factor(co2) * tempFactor(temp) * 2;
}
export type Limiting = "light" | "co2" | "temp";
export function limitingFactor(light: number, co2: number, temp: number): Limiting {
  const f: [Limiting, number][] = [["light", lightFactor(light)], ["co2", co2Factor(co2)], ["temp", tempFactor(temp)]];
  return f.reduce((a, c) => (c[1] < a[1] ? c : a))[0];
}

/* ---------- Thẩm thấu ---------- */
/** % thay đổi khối lượng của khoai trong dung dịch nồng độ c (M); đẳng trương tại iso. */
export const potatoChange = (c: number, iso = 0.3) => (30 * (iso - c)) / (0.5 + c);
/** Nội suy điểm khối lượng không đổi từ các điểm (nồng độ, % đổi). */
export function isotonicPoint(pts: [number, number][]): number | null {
  const s = [...pts].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i + 1 < s.length; i++) {
    const [x1, y1] = s[i];
    const [x2, y2] = s[i + 1];
    if (y1 === 0) return x1;
    if (y1 * y2 < 0) return x1 + ((0 - y1) * (x2 - x1)) / (y2 - y1);
  }
  return null;
}
export const cellVolume = (c: number, iso = 0.3) => 1 + potatoChange(c, iso) / 100;

/* ---------- Tăng trưởng quần thể ---------- */
export const expGrowth = (n0: number, r: number, t: number) => n0 * Math.exp(r * t);
export const logisticGrowth = (n0: number, r: number, k: number, t: number) => k / (1 + ((k - n0) / n0) * Math.exp(-r * t));
export const doublingTime = (r: number) => Math.LN2 / r;
export const maxGrowthRate = (r: number, k: number) => (r * k) / 4;

/* ---------- Enzym ---------- */
export const enzymeTemp = (temp: number, opt = 37) => {
  const w = temp < opt ? 16 : 5;
  return Math.exp(-(((temp - opt) / w) ** 2));
};
export const enzymePh = (ph: number, opt = 7) => Math.exp(-(((ph - opt) / 1.4) ** 2));
export const michaelisMenten = (s: number, vmax: number, km: number) => (vmax * s) / (km + s);
export const enzymeRate = (s: number, temp: number, ph: number, vmax = 100, km = 2, tOpt = 37, phOpt = 7) =>
  michaelisMenten(s, vmax, km) * enzymeTemp(temp, tOpt) * enzymePh(ph, phOpt);
export const denatured = (temp: number) => temp > 50;

/* ---------- Hardy–Weinberg ---------- */
export function genotypeFreq(p: number) {
  const q = 1 - p;
  return { pp: p * p, pq: 2 * p * q, qq: q * q };
}
export function hwChiSquare(obs: { AA: number; Aa: number; aa: number }) {
  const n = obs.AA + obs.Aa + obs.aa;
  const p = (2 * obs.AA + obs.Aa) / (2 * n);
  const f = genotypeFreq(p);
  const e = [f.pp * n, f.pq * n, f.qq * n];
  const o = [obs.AA, obs.Aa, obs.aa];
  return o.reduce((s, x, i) => s + (e[i] > 0 ? (x - e[i]) ** 2 / e[i] : 0), 0);
}
/** Trôi dạt di truyền: mỗi thế hệ lấy mẫu 2N alen. Trả về dãy tần số p. */
export function driftRun(p0: number, popSize: number, gens: number, rand: () => number): number[] {
  const out = [p0];
  let p = p0;
  for (let g = 0; g < gens; g++) {
    let a = 0;
    const m = 2 * popSize;
    for (let i = 0; i < m; i++) if (rand() < p) a++;
    p = a / m;
    out.push(p);
  }
  return out;
}

/* ---------- Tháp năng lượng ---------- */
export const TROPHIC = ["Sinh vật sản xuất", "Tiêu thụ bậc 1", "Tiêu thụ bậc 2", "Tiêu thụ bậc 3", "Tiêu thụ bậc 4"];
export function energyLevels(producer: number, eff: number, levels: number) {
  return Array.from({ length: levels }, (_, i) => producer * eff ** i);
}
export const ecoEfficiency = (upper: number, lower: number) => upper / lower;

/* ---------- Lai hai cặp tính trạng ---------- */
/** Kiểu gen một locus theo số alen trội: 2 = AA, 1 = Aa, 0 = aa. */
export const alleles = (n: number) => (n === 2 ? ["A", "A"] : n === 1 ? ["A", "a"] : ["a", "a"]);
/** Gamete: alen locus 1 (A/a) + alen locus 2 (B/b). */
export function gametes(a: number, b: number): string[] {
  const out: string[] = [];
  for (const x of alleles(a)) for (const y of alleles(b).map((z) => (z === "A" ? "B" : "b"))) out.push(x + y);
  return out;
}
const sortGeno = (g: string) => [g[0], g[1]].sort().join("") + [g[2], g[3]].sort().join("");
export const phenotypeOf = (g: string): "A_B_" | "A_bb" | "aaB_" | "aabb" => {
  const dA = g.includes("A");
  const dB = g.includes("B");
  return dA && dB ? "A_B_" : dA ? "A_bb" : dB ? "aaB_" : "aabb";
};
export function punnett4(p1: [number, number], p2: [number, number]) {
  const g1 = gametes(p1[0], p1[1]);
  const g2 = gametes(p2[0], p2[1]);
  return { g1, g2, cells: g1.map((x) => g2.map((y) => ({ geno: x[0] + y[0] + x[1] + y[1], pheno: phenotypeOf(x[0] + y[0] + x[1] + y[1]) }))) };
}
export type Pheno = "A_B_" | "A_bb" | "aaB_" | "aabb";
export const PHENOS: Pheno[] = ["A_B_", "A_bb", "aaB_", "aabb"];
export function phenoProbs(p1: [number, number], p2: [number, number]): Record<Pheno, number> {
  const out: Record<Pheno, number> = { A_B_: 0, A_bb: 0, aaB_: 0, aabb: 0 };
  const g = punnett4(p1, p2).cells.flat();
  for (const c of g) out[c.pheno] += 1 / g.length;
  return out;
}
export function simulateOffspring(p1: [number, number], p2: [number, number], n: number, rand: () => number): Record<Pheno, number> {
  const pr = phenoProbs(p1, p2);
  const out: Record<Pheno, number> = { A_B_: 0, A_bb: 0, aaB_: 0, aabb: 0 };
  for (let i = 0; i < n; i++) {
    let r = rand();
    for (const k of PHENOS) {
      if (r < pr[k] || k === "aabb") { out[k]++; break; }
      r -= pr[k];
    }
  }
  return out;
}
export const genoLabel = (g: string) => sortGeno(g);
