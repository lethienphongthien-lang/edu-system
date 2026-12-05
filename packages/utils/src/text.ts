/** Bỏ dấu tiếng Việt, giữ nguyên hoa/thường: "Đà Nẵng" -> "Da Nang". */
export function foldVietnamese(input: string): string {
  return input.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");
}

/** Chuẩn hoá để so khớp tìm kiếm: bỏ dấu, chữ thường, cắt khoảng trắng hai đầu. */
export function normalizeSearch(input: string): string {
  return foldVietnamese(input).toLowerCase().trim();
}

/** Tiêu đề tiếng Việt -> slug ASCII: "Tin mới 2026" -> "tin-moi-2026". */
export function slugify(input: string, { maxLength = 80, fallback = "bai-viet" } = {}): string {
  return foldVietnamese(input).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, maxLength) || fallback;
}
