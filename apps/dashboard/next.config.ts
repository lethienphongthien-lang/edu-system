import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  transpilePackages: ["@edu/auth"],
  poweredByHeader: false,
  serverExternalPackages: ["@prisma/client"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Cache-Control", value: "private, no-store" }, // số liệu nhạy cảm: không để trình duyệt/CDN lưu
      ],
    }];
  },
  turbopack: { root: path.join(__dirname, "..", "..") },
};

export default nextConfig;
