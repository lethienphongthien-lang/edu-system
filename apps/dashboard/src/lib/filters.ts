import "server-only";
import { prisma } from "@/lib/prisma";

export type SP = Record<string, string | string[] | undefined>;
export type Filters = { yearId: string; termId: string | null; gradeId: string | null; days: number };

export const DAY_OPTIONS = [7, 14, 30, 60, 90];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Đọc bộ lọc từ URL (?year=&term=&grade=&days=). Giá trị không hợp lệ rơi về mặc định (năm/học kỳ đang diễn ra). */
export async function resolveFilters(sp: SP) {
  const now = new Date();
  const years = await prisma.academicYear.findMany({ orderBy: { startDate: "desc" } });
  if (years.length === 0) return null;
  const wantYear = one(sp.year);
  const year = years.find((y) => y.id === wantYear) ?? years.find((y) => y.startDate <= now && y.endDate >= now) ?? years[0];
  const [terms, grades] = await Promise.all([
    prisma.academicTerm.findMany({ where: { academicYearId: year.id }, orderBy: { startDate: "asc" } }),
    prisma.gradeLevel.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const wantTerm = one(sp.term);
  const term = terms.find((t) => t.id === wantTerm) ?? terms.find((t) => t.startDate <= now && t.endDate >= now) ?? terms[terms.length - 1] ?? null;
  const gradeId = grades.find((g) => g.id === one(sp.grade))?.id ?? null;
  const d = Number(one(sp.days));
  const days = DAY_OPTIONS.includes(d) ? d : 14;
  const f: Filters = { yearId: year.id, termId: term?.id ?? null, gradeId, days };
  return { f, year, term, years, terms, grades };
}
export type Resolved = NonNullable<Awaited<ReturnType<typeof resolveFilters>>>;

/** Điều kiện lọc lớp theo năm học và khối. */
export const classWhere = (f: Filters) => ({ academicYearId: f.yearId, ...(f.gradeId ? { gradeLevelId: f.gradeId } : {}) });
