import test from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES } from "../src/lib/templates.ts";
import { normalizeContent, normalizeGrading } from "../src/lib/validate.ts";

test("mỗi mẫu có khoá riêng và đủ mô tả", () => {
  const keys = TEMPLATES.map((t) => t.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const t of TEMPLATES) assert.ok(t.label && t.desc && t.emoji, t.key);
});

for (const t of TEMPLATES.filter((x) => x.subject)) {
  test(`mẫu "${t.label}": nội dung và thang điểm hợp lệ để giáo viên sửa và lưu`, () => {
    const s = t.subject!;
    assert.doesNotThrow(() => normalizeGrading(s.grading));
    assert.ok(s.modules.length > 0);
    const slugs = new Set(s.modules.map((m) => m.slug));
    for (const m of s.modules) {
      const content = m.kind === "quiz" ? m.sets : m.kind === "flashcards" ? m.cards : m.tasks;
      assert.doesNotThrow(() => normalizeContent(m.kind, content), `${m.slug}`);
      if (m.kind === "quiz") for (const set of m.sets) for (const q of set.questions) assert.ok(q.answer < q.options.length, `${q.id}: đáp án đúng nằm trong danh sách`);
    }
    for (const slug of s.exam?.modules ?? []) assert.ok(slugs.has(slug) && s.modules.find((m) => m.slug === slug)!.kind === "quiz", `đề thi trỏ tới mô-đun trắc nghiệm có thật: ${slug}`);
  });
}
