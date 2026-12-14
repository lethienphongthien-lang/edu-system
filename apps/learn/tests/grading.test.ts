import test from "node:test";
import assert from "node:assert/strict";
import { countWords, levelOf, overall, roundTo, scoreFromCorrect, type Grading } from "../src/lib/grading.ts";

const g: Grading = { scale: 10, step: 0.5, belowLabel: "Chưa đạt B1", levels: [{ min: 4, label: "B1" }, { min: 6, label: "B2" }, { min: 8.5, label: "C1" }] };

test("làm tròn theo bước", () => {
  assert.equal(roundTo(5.74, 0.5), 5.5);
  assert.equal(roundTo(5.75, 0.5), 6);
  assert.equal(roundTo(7.3, 1), 7);
});
test("điểm từ số câu đúng", () => {
  assert.equal(scoreFromCorrect(7, 10, g), 7);
  assert.equal(scoreFromCorrect(0, 0, g), 0);
  assert.equal(scoreFromCorrect(17, 35, g), 5);
});
test("bậc năng lực", () => {
  assert.equal(levelOf(3.5, g), "Chưa đạt B1");
  assert.equal(levelOf(4, g), "B1");
  assert.equal(levelOf(6, g), "B2");
  assert.equal(levelOf(8, g), "B2");
  assert.equal(levelOf(8.5, g), "C1");
});
test("trung bình bỏ qua mục trống", () => {
  assert.equal(overall([6, 7, null, undefined], 0.5), 6.5);
  assert.equal(overall([null], 0.5), null);
});
test("đếm từ", () => {
  assert.equal(countWords("  hello   world "), 2);
  assert.equal(countWords(""), 0);
});
