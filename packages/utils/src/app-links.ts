const applications = {
  educonnect: { vi: ["EduConnect", "Quản lý nhà trường, học tập"], en: ["EduConnect", "School and learning management"] },
  doan: { vi: ["Cổng Đoàn", "Cổng thông tin Đoàn trường"], en: ["Youth Union", "School Youth Union portal"] },
  dashboard: { vi: ["Dashboard", "Tổng quan lãnh đạo"], en: ["Dashboard", "Leadership overview"] },
  library: { vi: ["Thư viện", "Tra cứu và mượn trả sách"], en: ["Library", "Find, borrow and return books"] },
} as const;

type App = keyof typeof applications;
export type AppLink = { href: string; label: string; description: string };

export function appLinksFor(
  current: App,
  urls: Partial<Record<App, string | undefined>>,
  locale: "vi" | "en" = "vi",
): AppLink[] {
  const links: AppLink[] = [];
  for (const app of Object.keys(applications) as App[]) {
    const configured = urls[app]?.trim();
    if (app === current || !configured) continue;
    try {
      const url = new URL(configured);
      if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) continue;
      const [label, description] = applications[app][locale];
      links.push({ href: url.href, label, description });
    } catch {
      continue;
    }
  }
  return links;
}
