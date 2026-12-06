import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { getSchool } from "@/lib/school";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getSchool();
  const title = brand.schoolName === "Thư viện" ? "Thư viện | Edu System" : `Thư viện · ${brand.schoolName}`;
  return {
    title,
    description: "Quản lý biên mục, bản sao, bạn đọc, mượn trả và kiểm kê kho sách",
    robots: { index: false, follow: false },
    icons: {
      icon: brand.logoUrl ? [{ url: brand.logoUrl }] : [{ url: "/favicon.svg", type: "image/svg+xml" }],
      shortcut: [brand.logoUrl || "/favicon.svg"],
      apple: brand.logoUrl ? [{ url: brand.logoUrl }] : [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D9488",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const mode = (await cookies()).get("mode")?.value;
  const dark = mode === "dark";
  return (
    <html lang="vi" data-dark={dark ? "1" : "0"} suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
