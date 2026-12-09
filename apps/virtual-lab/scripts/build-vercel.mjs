// Tạo .vercel/output (Build Output API v3): giao diện tĩnh + một hàm serverless cho /api.
// Chạy sau `npm run build` (đã tạo dist/). Không cần chuyển TypeScript trên Vercel: hàm được đóng gói sẵn bằng esbuild.
import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

if (!existsSync("dist/index.html")) throw new Error("Thiếu dist/. Chạy `npm run build` trước.");
const out = ".vercel/output";
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/functions/api.func`, { recursive: true });
cpSync("dist", `${out}/static`, { recursive: true });

await build({
  entryPoints: ["server/vercel.ts"],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  outfile: `${out}/functions/api.func/index.mjs`,
  external: ["pg-native"],
  // Một số thư viện CJS (pg) gọi require() cho module có sẵn của Node; cần require trong gói ESM.
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);" },
  logLevel: "info",
});

writeFileSync(
  `${out}/functions/api.func/.vc-config.json`,
  JSON.stringify({ runtime: "nodejs22.x", handler: "index.mjs", launcherType: "Nodejs", regions: ["sin1"], maxDuration: 15 }, null, 2),
);
writeFileSync(
  `${out}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: "^/api/(.*)$", dest: "/api?__p=$1" },
        { handle: "filesystem" },
        { src: "/(.*)", dest: "/index.html" },
      ],
    },
    null,
    2,
  ),
);
console.log("Đã tạo .vercel/output");
