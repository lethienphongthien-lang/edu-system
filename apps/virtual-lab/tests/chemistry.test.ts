import assert from "node:assert/strict";
import { test } from "node:test";
import * as m from "../src/experiments/models-chemistry.ts";

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("khí lí tưởng: 1 mol, 273,15 K, 22,4 L cho khoảng 101 kPa; Boyle P1V1 = P2V2", () => {
  close(m.gasPressure(1, 273.15, 22.4), 101.38, 0.1);
  close(m.gasPressure(1, 300, 10) * 10, m.gasPressure(1, 300, 5) * 5);
  close(m.gasVolume(2, 300, m.gasPressure(2, 300, 7)), 7);
});

test("pha loãng: C1V1 = C2V2", () => {
  close(m.dilutedConc(2, 50, 200), 0.5);
  close(m.waterToAdd(2, 50, 0.5), 150);
});

test("pin điện hóa: Zn-Cu 1,10 V, Cu-Ag 0,46 V, anot là kim loại có E° nhỏ hơn", () => {
  const E = (s: string) => m.METALS.find((x) => x.sym === s)!.E;
  close(m.cellEmf(E("Cu"), E("Zn")), 1.1);
  close(m.cellEmf(E("Ag"), E("Cu")), 0.46);
  const zn = m.METALS.findIndex((x) => x.sym === "Zn");
  const cu = m.METALS.findIndex((x) => x.sym === "Cu");
  assert.deepEqual(m.orderElectrodes(cu, zn), [zn, cu]);
});

test("chu kì bán rã: sau mỗi T còn một nửa", () => {
  close(m.remaining(800, 10, 5), 200);
  close(m.decayProb(5, 5), 0.5);
});

test("nhiệt lượng: Q = mcΔT và cân bằng nhiệt", () => {
  close(m.heatQ(100, 4.18, 10), 4180);
  close(m.tempChange(4180, 100, 4.18), 10);
  close(m.mixFinalTemp(100, 4.18, 20, 100, 4.18, 80), 50);
  const Tf = m.mixFinalTemp(200, 0.385, 100, 100, 4.18, 20);
  assert.ok(Tf > 20 && Tf < 100);
  close(200 * 0.385 * (100 - Tf), 100 * 4.18 * (Tf - 20), 1e-6);
});

test("độ tan: nội suy, KNO3 tăng mạnh còn NaCl gần như phẳng", () => {
  const kno3 = m.SALTS[0].data;
  close(m.solubilityAt(kno3, 20), 31.6);
  close(m.solubilityAt(kno3, 30), (31.6 + 63.9) / 2);
  assert.ok(m.solubilityAt(kno3, 80) / m.solubilityAt(kno3, 20) > 4);
  const nacl = m.SALTS[3].data;
  assert.ok(m.solubilityAt(nacl, 100) - m.solubilityAt(nacl, 0) < 5);
  assert.equal(m.solutionState(20, 31.6, false), "unsat");
  assert.equal(m.solutionState(50, 31.6, false), "super");
  assert.equal(m.solutionState(50, 31.6, true), "crystals");
  close(m.crystalMass(50, 31.6), 18.4);
});

test("cân bằng N2O4 ⇌ 2NO2: K tăng theo T, nghiệm thỏa K", () => {
  close(m.kEq(298), 0.0059, 1e-9);
  assert.ok(m.kEq(350) > m.kEq(298) * 10);
  const K = m.kEq(298);
  const c2 = m.eqNO2(K, 0.05);
  const c1 = 0.05 - c2 / 2;
  close((c2 * c2) / c1, K, 1e-9);
});

test("axit yếu: pH gần đúng, HCl 0,1 M có pH 1, độ điện li tăng khi pha loãng", () => {
  close(m.phOf(1e7, 0.1), 1, 1e-3);
  const exact = m.phOf(1.8e-5, 0.1);
  close(exact, m.phWeakApprox(1.8e-5, 0.1), 0.01);
  close(exact, 2.88, 0.01);
  assert.ok(m.alphaOf(1.8e-5, 0.001) > m.alphaOf(1.8e-5, 0.1));
  close(m.alphaOf(1.8e-5, 0.1), 0.0133, 0.0005);
  close(m.phOf(1e-20, 0.1), 7, 0.05);
});
