import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { getSchool } from "@/lib/school";

export const dynamic = "force-dynamic"; // tên và logo trường lấy từ DB, không dựng sẵn lúc build

/** Giống EduConnect: logo trường làm biểu tượng tab; chưa có thì dùng biểu tượng mặc định. */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSchool();
  return {
    title: `Tổng quan · ${s.name}`,
    robots: { index: false, follow: false },
    icons: s.custom
      ? { icon: [{ url: s.logo }], shortcut: [s.logo], apple: [{ url: s.logo }] }
      : { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon-48.png", sizes: "48x48", type: "image/png" }], apple: "/favicon.png" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("dash_theme")?.value === "dark" ? "dark" : "light"; // mặc định sáng
  return (
    <html lang="vi" data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
