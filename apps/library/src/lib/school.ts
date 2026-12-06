import { cache } from "react";
import { rows } from "./db";

export type ExternalLinkItem = { label: string; subtitle: string; href: string };

const trim = (u: string) => u.replace(/\/+$/, "");

function validHttpUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? trim(url.href) : null;
  } catch {
    return null;
  }
}

export function externalAppLinks(): ExternalLinkItem[] {
  const candidates: Array<[string, string, string | undefined]> = [
    ["EduConnect", "Quản lý nhà trường, học tập", process.env.EDUCONNECT_URL],
    ["Cổng Đoàn", "Cổng thông tin Đoàn trường", process.env.DOAN_URL],
    ["Dashboard", "Tổng quan lãnh đạo", process.env.DASHBOARD_URL],
  ];
  return candidates.flatMap(([label, subtitle, raw]) => {
    const href = validHttpUrl(raw);
    return href ? [{ label, subtitle, href }] : [];
  });
}

export const getSchool = cache(async () => {
  const eduBase = validHttpUrl(process.env.EDUCONNECT_URL);
  try {
    const [hasTable] = await rows<{ exists: boolean }>(
      `SELECT to_regclass('edu."SchoolSetting"') IS NOT NULL AS exists`,
    );
    if (hasTable?.exists) {
      const [setting] = await rows<{ schoolName: string; logoUrl: string | null }>(
        `SELECT "schoolName", "logoUrl" FROM edu."SchoolSetting" WHERE id='school' LIMIT 1`,
      );
      if (setting) {
        const rawLogo = setting.logoUrl ?? "";
        const logoUrl = rawLogo
          ? rawLogo.startsWith("/") && eduBase
            ? `${eduBase}${rawLogo}`
            : /^https?:\/\//.test(rawLogo)
              ? rawLogo
              : ""
          : "";
        return { schoolName: setting.schoolName || "Thư viện", logoUrl };
      }
    }
  } catch {
    // Chế độ độc lập hoặc chưa cấu hình schema edu: dùng mặc định.
  }
  return { schoolName: "Thư viện", logoUrl: "" };
});
