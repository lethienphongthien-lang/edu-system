import assert from "node:assert/strict";
import { test } from "node:test";
import { equilibrium, equivalenceVolume, flight, simulateLv, titrationPh } from "../src/experiments/models.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("ném xiên: tầm xa lớn nhất ở 45 độ khi h0 = 0", () => {
  const r = (deg: number) => flight(20, deg, 0, 9.8).range;
  assert.ok(r(45) > r(30) && r(45) > r(60));
  close(r(45), (20 * 20) / 9.8, 1e-9);
  close(r(30), r(60), 1e-9);
});

test("ném xiên: độ cao và thời gian bay", () => {
  const f = flight(10, 90, 0, 10);
  close(f.maxHeight, 5);
  close(f.time, 2);
});

test("chuẩn độ: pH 7 tại điểm tương đương, axit 0,1 M có pH 1", () => {
  close(titrationPh(0.1, 25, 0.1, 0), 1, 1e-9);
  close(titrationPh(0.1, 25, 0.1, 25), 7, 1e-6);
  assert.ok(titrationPh(0.1, 25, 0.1, 30) > 10);
  close(equivalenceVolume(0.1, 25, 0.2), 12.5);
});

test("mồi - thú săn mồi: đứng yên ở điểm cân bằng", () => {
  const p = { a: 1, b: 0.1, c: 1.5, d: 0.075, prey0: 20, pred0: 10 };
  const eq = equilibrium(p);
  close(eq.prey, 20);
  close(eq.pred, 10);
  const { prey } = simulateLv(p, 20);
  close(prey[prey.length - 1][1], 20, 1e-3);
});

import { circuit, cross, pendulumPeriod, selectionRun } from "../src/experiments/models.ts";
import { linearFit, powerFit } from "../src/lib/fit.ts";

test("con lắc: biên độ nhỏ khớp 2π√(L/g), biên độ lớn thì chu kỳ dài hơn", () => {
  const small = pendulumPeriod(1, 2, 9.8);
  close(small, 2 * Math.PI * Math.sqrt(1 / 9.8), 1e-3);
  assert.ok(pendulumPeriod(1, 60, 9.8) > small * 1.05);
});

test("mạch điện: nối tiếp và song song", () => {
  const s = circuit(12, 20, 40, "series");
  close(s.req, 60);
  close(s.current, 0.2);
  close(s.u1 + s.u2, 12);
  const p = circuit(12, 30, 60, "parallel");
  close(p.req, 20);
  close(p.i1 + p.i2, p.current);
});

test("chọn lọc: nền sẫm làm tăng bướm sẫm, nền sáng làm giảm", () => {
  assert.ok(selectionRun(0.5, 0.9, 0.3, 20).at(-1)![1] > 0.9);
  assert.ok(selectionRun(0.5, 0.1, 0.3, 20).at(-1)![1] < 0.1);
});

test("Mendel: Aa x Aa cho 3 trội : 1 lặn", () => {
  const c = cross(1, 1);
  close(c.dominant, 0.75);
  close(c.aa, 0.25);
  close(cross(2, 0).dominant, 1);
});

test("khớp số liệu: tìm đúng số mũ và hệ số góc", () => {
  const xs = [1, 2, 3, 4, 5];
  const sq = powerFit(xs, xs.map((x) => 3 * x * x))!;
  close(sq.b, 2, 1e-9);
  close(sq.a, 3, 1e-9);
  const lin = linearFit(xs, xs.map((x) => 2 * x + 1))!;
  close(lin.a, 2, 1e-9);
  close(lin.b, 1, 1e-9);
  assert.equal(linearFit([2, 2, 2], [1, 2, 3]), null);
});
