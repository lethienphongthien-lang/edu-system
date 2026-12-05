import test from "node:test";
import assert from "node:assert/strict";
import { foldVietnamese, normalizeSearch, slugify } from "./text.ts";

test("foldVietnamese bỏ dấu và đ/Đ, giữ hoa thường", () => {
  assert.equal(foldVietnamese("Đà Nẵng đẹp"), "Da Nang dep");
});
test("normalizeSearch chữ thường, cắt khoảng trắng", () => {
  assert.equal(normalizeSearch("  Nguyễn Văn Ăn "), "nguyen van an");
});
test("slugify", () => {
  assert.equal(slugify("Tin mới 2026!"), "tin-moi-2026");
  assert.equal(slugify("???"), "bai-viet");
  assert.equal(slugify("a".repeat(200)).length, 80);
});
