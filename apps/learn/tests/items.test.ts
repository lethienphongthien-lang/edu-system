import test from "node:test";
import assert from "node:assert/strict";
import { appendItem, moveItem, parseCards, removeItem, replaceItem } from "../src/lib/items.ts";
import { ValidationError } from "../src/lib/validate.ts";

const card = (front: string) => ({ front, back: "b" });
test("thêm, sửa, xoá, đổi thứ tự", () => {
  let c = appendItem([], "flashcards", card("a"));
  c = appendItem(c, "flashcards", card("b"));
  assert.equal(c.length, 2);
  const [a, b] = c;
  c = moveItem(c, b.id, -1);
  assert.deepEqual(c.map((x) => x.front), ["b", "a"]);
  assert.equal(moveItem(c, c[0].id, -1), c, "đã ở đầu thì không đổi");
  c = replaceItem(c, "flashcards", a.id, card("A mới"));
  assert.equal(c.find((x) => x.id === a.id)!.front, "A mới", "giữ nguyên id khi sửa");
  assert.deepEqual(removeItem(c, a.id).map((x) => x.id), [b.id]);
});
test("sửa mục không tồn tại / dữ liệu sai", () => {
  assert.throws(() => replaceItem([], "flashcards", "x", card("a")), ValidationError);
  assert.throws(() => appendItem([], "quiz", { title: "x", questions: [] }), ValidationError);
});
test("parse thẻ hàng loạt", () => {
  const r = parseCards("a | b | c\n\nthiếu\n x | y ");
  assert.deepEqual(r.cards, [{ front: "a", back: "b", hint: "c" }, { front: "x", back: "y", hint: undefined }]);
  assert.equal(r.skipped, 1);
});
