import { normalizeContent, ValidationError, type Kind } from "./validate";

/** Thao tác trên từng mục (đề, thẻ) trong content của một mô-đun. Thuần hàm, có test. */
type Item = { id: string } & Record<string, unknown>;

const one = (kind: Kind, raw: unknown, id?: string): Item => {
  const [it] = normalizeContent(kind, [id && raw && typeof raw === "object" ? { ...(raw as object), id } : raw]) as Item[];
  return it;
};

export function appendItem(content: Item[], kind: Kind, raw: unknown): Item[] {
  return [...content, one(kind, raw)];
}
export function replaceItem(content: Item[], kind: Kind, itemId: string, raw: unknown): Item[] {
  if (!content.some((c) => c.id === itemId)) throw new ValidationError("Không tìm thấy mục cần sửa");
  return content.map((c) => (c.id === itemId ? one(kind, raw, itemId) : c));
}
export const removeItem = (content: Item[], itemId: string): Item[] => content.filter((c) => c.id !== itemId);
export function moveItem(content: Item[], itemId: string, dir: -1 | 1): Item[] {
  const i = content.findIndex((c) => c.id === itemId), j = i + dir;
  if (i < 0 || j < 0 || j >= content.length) return content;
  const out = [...content]; [out[i], out[j]] = [out[j], out[i]];
  return out;
}
/** "trước | sau | gợi ý" mỗi dòng một thẻ; trả về thẻ hợp lệ và số dòng bị bỏ qua. */
export function parseCards(text: string): { cards: { front: string; back: string; hint?: string }[]; skipped: number } {
  const cards: { front: string; back: string; hint?: string }[] = [];
  let skipped = 0;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const [front, back, hint] = line.split("|").map((x) => x.trim());
    if (front && back) cards.push({ front, back, hint: hint || undefined }); else skipped++;
  }
  return { cards, skipped };
}
