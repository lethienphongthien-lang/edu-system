/** Các hàm tính thuần cho thí nghiệm Hóa học bổ sung (không phụ thuộc React). */

export const R_KPA = 8.314; // kPa·L/(mol·K)

/** Định luật khí lí tưởng: P = nRT/V, P (kPa), V (L), T (K). */
export const gasPressure = (n: number, T: number, V: number) => (n * R_KPA * T) / V;
export const gasVolume = (n: number, T: number, P: number) => (n * R_KPA * T) / P;

/** Pha loãng: C2 = C1 V1 / V2. */
export const dilutedConc = (c1: number, v1: number, v2: number) => (c1 * v1) / v2;
export const waterToAdd = (c1: number, v1: number, c2: number) => (c1 * v1) / c2 - v1;

/** Thế điện cực chuẩn khử (V) ở 25 °C. */
export interface Metal { sym: string; ion: string; E: number; color: string }
export const METALS: Metal[] = [
  { sym: "Mg", ion: "Mg²⁺", E: -2.37, color: "#94a3b8" },
  { sym: "Zn", ion: "Zn²⁺", E: -0.76, color: "#64748b" },
  { sym: "Fe", ion: "Fe²⁺", E: -0.44, color: "#78716c" },
  { sym: "Ni", ion: "Ni²⁺", E: -0.25, color: "#84a98c" },
  { sym: "Pb", ion: "Pb²⁺", E: -0.13, color: "#6b7280" },
  { sym: "Cu", ion: "Cu²⁺", E: 0.34, color: "#c2410c" },
  { sym: "Ag", ion: "Ag⁺", E: 0.8, color: "#cbd5e1" },
];
/** E°pin = E°catot - E°anot. */
export const cellEmf = (eCathode: number, eAnode: number) => eCathode - eAnode;
/** Kim loại có E° nhỏ hơn là anot. Trả về [chỉ số anot, chỉ số catot]. */
export function orderElectrodes(i: number, j: number): [number, number] {
  return METALS[i].E <= METALS[j].E ? [i, j] : [j, i];
}

/** Phân rã phóng xạ. */
export const remaining = (n0: number, t: number, half: number) => n0 * 0.5 ** (t / half);
export const decayProb = (dt: number, half: number) => 1 - 0.5 ** (dt / half);

/** Nhiệt lượng Q = m c ΔT (m gam, c J/(g·K), Q J). */
export const heatQ = (m: number, c: number, dT: number) => m * c * dT;
export const tempChange = (Q: number, m: number, c: number) => Q / (m * c);
/** Nhiệt độ cuối khi trộn hai vật (không mất nhiệt). */
export const mixFinalTemp = (m1: number, c1: number, T1: number, m2: number, c2: number, T2: number) => (m1 * c1 * T1 + m2 * c2 * T2) / (m1 * c1 + m2 * c2);

export interface Substance { id: string; vi: string; en: string; c: number; color: string }
export const SUBSTANCES: Substance[] = [
  { id: "water", vi: "Nước", en: "Water", c: 4.18, color: "#38bdf8" },
  { id: "al", vi: "Nhôm", en: "Aluminium", c: 0.9, color: "#94a3b8" },
  { id: "fe", vi: "Sắt", en: "Iron", c: 0.449, color: "#78716c" },
  { id: "cu", vi: "Đồng", en: "Copper", c: 0.385, color: "#c2410c" },
];

/** Độ tan (g / 100 g nước) tại 0, 20, 40, 60, 80, 100 °C. */
export interface Salt { id: string; name: string; data: number[]; color: string }
export const SOL_T = [0, 20, 40, 60, 80, 100];
export const SALTS: Salt[] = [
  { id: "KNO3", name: "KNO₃", data: [13.3, 31.6, 63.9, 110, 169, 246], color: "#ef4444" },
  { id: "NH4Cl", name: "NH₄Cl", data: [29.4, 37.2, 45.8, 55.3, 65.6, 77.3], color: "#f59e0b" },
  { id: "KCl", name: "KCl", data: [28, 34.2, 40, 45.8, 51.3, 56.3], color: "#22c55e" },
  { id: "NaCl", name: "NaCl", data: [35.7, 35.9, 36.4, 37.1, 38, 39.2], color: "#3b82f6" },
];
export function solubilityAt(data: number[], T: number) {
  const x = Math.min(100, Math.max(0, T)) / 20;
  const i = Math.min(4, Math.floor(x));
  return data[i] + (data[i + 1] - data[i]) * (x - i);
}
export type SolState = "unsat" | "sat" | "super" | "crystals";
export function solutionState(m: number, S: number, seeded: boolean): SolState {
  if (Math.abs(m - S) <= 0.5) return "sat";
  if (m < S) return "unsat";
  return seeded ? "crystals" : "super";
}
export const crystalMass = (m: number, S: number) => Math.max(0, m - S);

/** Cân bằng N2O4 ⇌ 2NO2: ΔH = +57,2 kJ/mol, Kc(298 K) = 0,0059. */
export const DH = 57200;
export const K298 = 0.0059;
export const kEq = (T: number) => K298 * Math.exp((-DH / 8.314) * (1 / T - 1 / 298));
/** Nồng độ NO2 cân bằng khi tổng c(N2O4 quy đổi) = cTot. */
export function eqNO2(K: number, cTot: number) {
  return (-K / 2 + Math.sqrt((K * K) / 4 + 4 * K * cTot)) / 2;
}

/** Axit yếu HA: giải [H+] có tính cả sự điện li của nước. */
export function hConc(Ka: number, C: number, Kw = 1e-14) {
  // h³ + Ka h² - (Ka C + Kw) h - Ka Kw = 0
  const f = (h: number) => h ** 3 + Ka * h ** 2 - (Ka * C + Kw) * h - Ka * Kw;
  let lo = 1e-14;
  let hi = C + 1e-6;
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi);
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return Math.sqrt(lo * hi);
}
export const phOf = (Ka: number, C: number) => -Math.log10(hConc(Ka, C));
export const alphaOf = (Ka: number, C: number) => Ka / (Ka + hConc(Ka, C));
/** Công thức gần đúng cho axit yếu: pH = ½(pKa - log C). */
export const phWeakApprox = (Ka: number, C: number) => 0.5 * (-Math.log10(Ka) - Math.log10(C));
export interface Acid { id: string; name: string; Ka: number; color: string }
export const ACIDS: Acid[] = [
  { id: "HCl", name: "HCl", Ka: 1e7, color: "#ef4444" },
  { id: "HF", name: "HF", Ka: 6.8e-4, color: "#f59e0b" },
  { id: "HCOOH", name: "HCOOH", Ka: 1.8e-4, color: "#22c55e" },
  { id: "CH3COOH", name: "CH₃COOH", Ka: 1.8e-5, color: "#3b82f6" },
  { id: "HCN", name: "HCN", Ka: 6.2e-10, color: "#a855f7" },
];
