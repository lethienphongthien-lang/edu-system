import "server-only";

const tabs: Record<string, string> = { titles: "catalog", copies: "copies", loans: "loans", "my-loans": "loans", overdue: "loans", stats: "reports" };

export function libraryAppUrl() {
  const configured = process.env.LIBRARY_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function libraryPageUrl(tab: string | null | undefined, search: string | null | undefined) {
  const base = libraryAppUrl();
  if (!base) return null;
  const url = new URL(base);
  if (tab && Object.hasOwn(tabs, tab)) url.searchParams.set("tab", tabs[tab]);
  if (tab === "overdue") url.searchParams.set("state", "overdue");
  if (search) url.searchParams.set("q", search.slice(0, 100));
  return url;
}
