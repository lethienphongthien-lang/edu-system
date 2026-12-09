export interface Fit {
  kind: "linear" | "power";
  /** linear: y = a·x + b ; power: y = a·x^b */
  a: number;
  b: number;
  r2: number;
}

function regress(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  if (sxx < 1e-12) return null;
  const slope = sxy / sxx;
  const icpt = my - slope * mx;
  const r2 = syy < 1e-12 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, icpt, r2 };
}

export function linearFit(xs: number[], ys: number[]): Fit | null {
  if (xs.length < 2) return null;
  const r = regress(xs, ys);
  return r && { kind: "linear", a: r.slope, b: r.icpt, r2: r.r2 };
}

/** y = k·x^n, khớp trên thang log-log. Cần x, y dương. */
export function powerFit(xs: number[], ys: number[]): Fit | null {
  const pts = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => x > 0 && y > 0);
  if (pts.length < 2) return null;
  const r = regress(
    pts.map((p) => Math.log(p[0])),
    pts.map((p) => Math.log(p[1])),
  );
  return r && { kind: "power", a: Math.exp(r.icpt), b: r.slope, r2: r.r2 };
}

export function evalFit(f: Fit, x: number): number {
  return f.kind === "linear" ? f.a * x + f.b : f.a * x ** f.b;
}
