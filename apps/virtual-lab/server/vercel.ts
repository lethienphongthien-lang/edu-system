import { getRequestListener } from "@hono/node-server";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "./app.ts";
import { createPool } from "./db.ts";

const listener = getRequestListener(createApp(createPool(), { secureCookie: true }).fetch);

/**
 * Hàm serverless của Vercel. Quy tắc định tuyến chuyển /api/<đường dẫn> sang /api?__p=<đường dẫn>;
 * ở đây khôi phục lại đường dẫn gốc để Hono khớp đúng route, dù Vercel giữ hay viết lại req.url.
 */
export default function handler(req: IncomingMessage, res: ServerResponse) {
  const u = new URL(req.url ?? "/", "http://local");
  const p = u.searchParams.get("__p");
  if (p !== null) {
    u.searchParams.delete("__p");
    req.url = `/api/${p}${u.search}`;
  }
  return listener(req, res);
}
