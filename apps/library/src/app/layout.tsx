import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Thư viện | Edu System", description: "Quản lý kho sách, bạn đọc và mượn trả" };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
