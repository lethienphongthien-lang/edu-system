import type { Metadata } from "next";
import "./app.css";

export const metadata: Metadata = { title: "Edu Learn — Học và thi thử", description: "Hệ thống học tập và thi thử nhiều môn: trắc nghiệm, flashcard, viết, nói và phòng thi." };

const themeScript = `try{var t=localStorage.getItem('edu:theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
