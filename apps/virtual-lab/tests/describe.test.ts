import assert from "node:assert/strict";
import { test } from "node:test";
import { describeRelation, plain } from "../src/lib/describe.ts";
import { linearFit, powerFit } from "../src/lib/fit.ts";

const xs = [1, 2, 3, 4, 5];
const range = { xMax: 5, yMax: 100 };

test("bỏ đơn vị trong nhãn", () => {
  assert.equal(plain("Tầm xa R (m)"), "Tầm xa R");
});

test("tên đại lượng giữa câu viết thường, đầu câu viết hoa", () => {
  const r = describeRelation(powerFit(xs, xs.map((x) => 3 * x * x))!, "Tốc độ v₀", "Tầm xa R (m)", range);
  assert.match(r.sentence.vi, /^Tốc độ v₀ gấp đôi thì tầm xa R gấp 4 lần\.$/);
});

test("ký hiệu đầu câu giữ nguyên chữ thường", () => {
  const r = describeRelation(powerFit(xs, xs.map((x) => 3 * x * x))!, "v₀ (m/s)", "Tầm xa R (m)", range);
  assert.equal(r.sentence.vi, "v₀ gấp đôi thì tầm xa R gấp 4 lần.");
});

test("bình phương: gấp đôi thì gấp 4", () => {
  const r = describeRelation(powerFit(xs, xs.map((x) => 3 * x * x))!, "v₀ (m/s)", "R (m)", range);
  assert.match(r.sentence.vi, /gấp 4 lần/);
  assert.match(r.sentence.en, /four times/);
  assert.equal(r.level, "high");
});

test("tỉ lệ nghịch và căn bậc hai", () => {
  assert.match(describeRelation(powerFit(xs, xs.map((x) => 10 / x))!, "R", "I", range).sentence.vi, /tỉ lệ nghịch/);
  assert.match(describeRelation(powerFit(xs, xs.map((x) => 2 * Math.sqrt(x)))!, "L", "T", range).sentence.vi, /căn bậc hai/);
});

test("tuyến tính: qua gốc thì tỉ lệ thuận, có hệ số tự do thì tăng đều, hằng số thì không phụ thuộc", () => {
  assert.match(describeRelation(linearFit(xs, xs.map((x) => 4 * x))!, "U", "I", range).sentence.vi, /tỉ lệ thuận/);
  assert.match(describeRelation(linearFit(xs, xs.map((x) => 4 * x + 50))!, "t", "T", range).sentence.vi, /tăng đều/);
  assert.match(describeRelation(linearFit(xs, [50, 50.1, 49.9, 50, 50.05])!, "m", "T", range).sentence.vi, /không phụ thuộc/);
});

test("dữ liệu nhiễu thì báo chưa rõ", () => {
  const r = describeRelation(linearFit(xs, [10, 80, 5, 90, 20])!, "a", "b", range);
  assert.equal(r.level, "low");
});
