import { slugify as baseSlugify } from "@edu/utils";

/** Chuyển tiêu đề tiếng Việt thành slug ASCII: "Tin mới 2026" -> "tin-moi-2026". */
export const slugify = (input: string) => baseSlugify(input);

export const uniqueSlug = (title: string) => `${slugify(title)}-${Math.random().toString(36).slice(2, 7)}`;
