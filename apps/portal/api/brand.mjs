import { EDUCONNECT, json } from "../lib/upstream.mjs";

// Tên trường và logo lấy từ EduConnect (manifest công khai), không nhập tay ở đây.
export async function GET() {
  const fallback = { name: "", logo: "" };
  try {
    const r = await fetch(`${EDUCONNECT}/manifest.webmanifest`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return json(fallback, 200, { "cache-control": "public, s-maxage=60" });
    const m = await r.json();
    const logo = (m.icons || []).map((i) => i.src).find((s) => /^https:\/\//.test(s)) || "";
    return json({ name: String(m.short_name || ""), logo }, 200, { "cache-control": "public, s-maxage=300, stale-while-revalidate=3600" });
  } catch {
    return json(fallback, 200, { "cache-control": "public, s-maxage=30" });
  }
}
