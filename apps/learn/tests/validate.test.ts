import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCards, normalizeGrading, normalizeQuiz, ValidationError } from "../src/lib/validate.ts";

const q = { q: "1+1?", options: ["1", "2"], answer: 1 };
test("quiz hợp lệ được chuẩn hoá", () => {
  const [s] = normalizeQuiz([{ title: " Bài 1 ", questions: [q] }]);
  assert.equal(s.title, "Bài 1");
  assert.equal(s.questions[0].explain, "");
  assert.ok(s.questions[0].id);
});
test("quiz sai bị từ chối", () => {
  assert.throws(() => normalizeQuiz([{ title: "x", questions: [] }]), ValidationError);
  assert.throws(() => normalizeQuiz([{ title: "x", questions: [{ ...q, answer: 5 }] }]), ValidationError);
  assert.throws(() => normalizeQuiz([{ title: "x", questions: [{ ...q, options: ["a"] }] }]), ValidationError);
  assert.throws(() => normalizeQuiz("rác"), ValidationError);
});
test("thẻ thiếu mặt sau bị từ chối", () => {
  assert.throws(() => normalizeCards([{ front: "a", back: " " }]), ValidationError);
  assert.equal(normalizeCards([{ front: "a", back: "b" }]).length, 1);
});
test("thang điểm", () => {
  const g = normalizeGrading({ scale: 10, step: 0.5, levels: [{ min: 6, label: "B2" }, { min: 4, label: "B1" }] });
  assert.deepEqual(g.levels.map((l) => l.label), ["B1", "B2"]);
  assert.throws(() => normalizeGrading({ scale: 0, step: 1 }), ValidationError);
});
