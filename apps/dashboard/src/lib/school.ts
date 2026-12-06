import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const trim = (u: string) => u.replace(/\/$/, "");
export const doanUrl = () => trim(process.env.DOAN_URL ?? "http://localhost:3000");
export const eduUrl = () => trim(process.env.EDUCONNECT_URL ?? "http://localhost:3001");
export function libraryUrl() {
  try {
    const url = new URL(process.env.LIBRARY_URL ?? "");
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** Tên và logo trường lấy từ cài đặt của EduConnect (logo dạng "/api/files/..." nằm ở máy chủ EduConnect nên thêm địa chỉ gốc). Chưa cấu hình thì dùng biểu tượng mặc định. */
export const getSchool = cache(async () => {
  const s = await prisma.schoolSetting.findUnique({ where: { id: "school" }, select: { schoolName: true, logoUrl: true } }).catch(() => null);
  const custom = s?.logoUrl ? (s.logoUrl.startsWith("/") ? `${eduUrl()}${s.logoUrl}` : s.logoUrl) : "";
  return { name: s?.schoolName ?? "Nhà trường", logo: custom || "/favicon.svg", custom: !!custom };
});
