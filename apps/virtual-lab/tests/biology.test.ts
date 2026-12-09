import assert from "node:assert/strict";
import { test } from "node:test";
import {
  denatured, doublingTime, driftRun, ecoEfficiency, energyLevels, enzymePh, enzymeRate, enzymeTemp, expGrowth, genotypeFreq, hwChiSquare, isotonicPoint,
  limitingFactor, logisticGrowth, michaelisMenten, mulberry32, phenoProbs, photosynthesisRate, potatoChange, punnett4, simulateOffspring,
} from "../src/experiments/models-biology.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("quang hợp: tăng rồi bão hòa theo ánh sáng; yếu tố giới hạn", () => {
  const r = (l: number) => photosynthesisRate(l, 400, 30);
  assert.ok(r(200) > r(100) && r(1200) > r(600));
  assert.ok(r(1200) - r(600) < r(200) - r(100) + 5 && r(1200) - r(600) < r(600) - r(300));

  assert.equal(limitingFactor(50, 1000, 30), "light");
  assert.equal(limitingFactor(1500, 50, 30), "co2");
  assert.equal(limitingFactor(1500, 1000, 5), "temp");
});

test("thẩm thấu: khối lượng không đổi ở nồng độ đẳng trương, giảm khi đậm hơn", () => {
  close(potatoChange(0.3), 0);
  assert.ok(potatoChange(0) > 0 && potatoChange(0.8) < 0);
  const pts: [number, number][] = [0, 0.2, 0.4, 0.6].map((c) => [c, potatoChange(c)]);
  close(isotonicPoint(pts)!, 0.3, 0.02);
});

test("quần thể: mũ, logistic và thời gian nhân đôi", () => {
  close(expGrowth(10, Math.LN2, 1), 20);
  close(doublingTime(Math.LN2), 1);
  close(logisticGrowth(10, 0.5, 1000, 0), 10);
  close(logisticGrowth(10, 0.5, 1000, 100), 1000, 1e-3);
  close(logisticGrowth(10, 0.5, 1000, Math.log(99) / 0.5), 500, 1e-6);
});

test("enzym: Michaelis–Menten và hình chuông", () => {
  close(michaelisMenten(2, 100, 2), 50);
  close(enzymeTemp(37), 1);
  assert.ok(enzymeTemp(60) < 0.01 && enzymeTemp(20) < 1 && enzymeTemp(20) > enzymeTemp(60));
  close(enzymePh(7), 1);
  assert.ok(enzymePh(3) < 0.1);
  close(enzymeRate(2, 37, 7), 50);
  assert.ok(denatured(60) && !denatured(37));
});

test("Hardy–Weinberg: tổng bằng 1, χ² bằng 0 ở cân bằng, trôi dạt mạnh hơn ở quần thể nhỏ", () => {
  const f = genotypeFreq(0.3);
  close(f.pp + f.pq + f.qq, 1);
  close(f.pq, 0.42);
  close(hwChiSquare({ AA: 9, Aa: 42, aa: 49 }), 0, 1e-9);
  const spread = (n: number) => {
    let s = 0;
    for (let i = 0; i < 40; i++) s += Math.abs(driftRun(0.5, n, 30, mulberry32(i + 1))[30] - 0.5);
    return s / 40;
  };
  assert.ok(spread(10) > spread(500));
});

test("tháp năng lượng: quy tắc 10%", () => {
  const e = energyLevels(10000, 0.1, 4);
  assert.deepEqual(e.map((x) => Math.round(x)), [10000, 1000, 100, 10]);
  close(ecoEfficiency(e[1], e[0]), 0.1);
});

test("lai hai cặp: AaBb x AaBb cho 9:3:3:1, 16 ô", () => {
  const P: [number, number] = [1, 1];
  const pn = punnett4(P, P);
  assert.equal(pn.cells.flat().length, 16);
  const pr = phenoProbs(P, P);
  close(pr.A_B_, 9 / 16);
  close(pr.A_bb, 3 / 16);
  close(pr.aaB_, 3 / 16);
  close(pr.aabb, 1 / 16);
  const t = phenoProbs([1, 1], [0, 0]);
  close(t.A_B_, 0.25);
  close(t.aabb, 0.25);
  const sim = simulateOffspring(P, P, 4000, mulberry32(7));
  assert.ok(Math.abs(sim.A_B_ / 4000 - 9 / 16) < 0.03);
});

test("lai hai cặp: nhãn kiểu gen đúng thứ tự", async () => {
  const { genoLabel } = await import("../src/experiments/models-biology.ts");
  assert.equal(genoLabel("aABb"), "AaBb");
  assert.equal(genoLabel("AAbb"), "AAbb");
});
