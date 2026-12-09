import assert from "node:assert/strict";
import { test } from "node:test";
import { collide1D, criticalAngle, inclineAccel, kinetic, lensImage, momentum, pullAccel, snell, springPeriod, springStretch, stringWaveSpeed, wavelength } from "../src/experiments/models-physics.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("mặt phẳng nghiêng: a = g(sinθ − μcosθ), ma sát đủ lớn thì đứng yên", () => {
  close(inclineAccel(30, 0, 10), 5);
  close(inclineAccel(45, 0.5, 10), 10 * (Math.SQRT1_2 - 0.5 * Math.SQRT1_2));
  assert.equal(inclineAccel(20, 0.5), 0);
});

test("Newton II: a = (F − μmg)/m", () => {
  close(pullAccel(10, 2, 0, 9.8), 5);
  close(pullAccel(20, 2, 0.5, 10), 5);
  assert.equal(pullAccel(5, 2, 0.5, 10), 0);
});

test("va chạm: bảo toàn động lượng; e = 1 bảo toàn động năng; e = 0 dính nhau", () => {
  const [a, b2] = collide1D(2, 3, 4, -1, 1);
  close(momentum(2, 3, a, b2), momentum(2, 3, 4, -1));
  close(kinetic(2, 3, a, b2), kinetic(2, 3, 4, -1));
  const [c, d] = collide1D(2, 3, 4, -1, 0);
  close(c, d);
  close(momentum(2, 3, c, d), 5);
  assert.ok(kinetic(2, 3, c, d) < kinetic(2, 3, 4, -1));
  const [x, y] = collide1D(1, 1, 3, 0, 1);
  close(x, 0);
  close(y, 3);
});

test("sóng cơ: v = √(T/μ), λ = v/f", () => {
  close(stringWaveSpeed(8, 0.5), 4);
  close(wavelength(4, 2), 2);
  close(stringWaveSpeed(32, 0.5) / stringWaveSpeed(8, 0.5), 2);
});

test("Snell: không khí → nước, thủy tinh → không khí và phản xạ toàn phần", () => {
  close(snell(1, 1.33, 30)!, (Math.asin(0.5 / 1.33) * 180) / Math.PI);
  close(snell(1, 1, 37)!, 37);
  assert.equal(snell(1.5, 1, 60), null);
  close(criticalAngle(1.5, 1)!, 41.8103, 1e-3);
  assert.equal(criticalAngle(1, 1.5), null);
});

test("thấu kính: 1/f = 1/d + 1/d′", () => {
  const r = lensImage(10, 30)!;
  close(1 / 10, 1 / 30 + 1 / r.dp);
  close(r.dp, 15);
  close(r.m, -0.5);
  assert.ok(r.real);
  const v = lensImage(10, 5)!;
  assert.ok(!v.real && v.dp < 0 && v.m > 1);
  close(lensImage(10, 20)!.m, -1);
  assert.equal(lensImage(10, 10), null);
});

test("con lắc lò xo: T = 2π√(m/k) và Δx = mg/k", () => {
  close(springPeriod(1, 4), Math.PI);
  close(springPeriod(4, 4) / springPeriod(1, 4), 2);
  close(springStretch(2, 20, 10), 1);
});
