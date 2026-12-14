import test from "node:test";
import assert from "node:assert/strict";
import { extendUntil, FREE, isPro, limitsFor, PRO } from "../src/lib/plans.ts";

const now = new Date("2026-12-10T00:00:00Z");
test("gói theo hạn", () => {
  assert.equal(isPro(null, now), false);
  assert.equal(isPro(new Date("2026-12-09T00:00:00Z"), now), false);
  assert.equal(limitsFor(new Date("2027-01-01T00:00:00Z"), now), PRO);
  assert.equal(limitsFor(undefined, now), FREE);
});
test("gia hạn cộng dồn", () => {
  assert.equal(extendUntil(null, 1, now).toISOString(), "2027-01-10T00:00:00.000Z");
  assert.equal(extendUntil(new Date("2027-03-01T00:00:00Z"), 3, now).toISOString(), "2027-06-01T00:00:00.000Z");
  assert.equal(extendUntil(new Date("2026-01-01T00:00:00Z"), 12, now).toISOString(), "2027-12-10T00:00:00.000Z");
});
