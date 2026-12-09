import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { existsSync } from "node:fs";
import { createApp } from "./app.ts";
import { createPool } from "./db.ts";

const app = createApp(createPool());

// Production: cùng một tiến trình phục vụ cả giao diện đã build (thư mục dist).
if (existsSync("dist/index.html")) {
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

const port = Number(process.env.PORT ?? 3006);
serve({ fetch: app.fetch, port, hostname: process.env.HOST ?? "127.0.0.1" }, () => console.log(`API Phòng thí nghiệm ảo: http://127.0.0.1:${port}`));
