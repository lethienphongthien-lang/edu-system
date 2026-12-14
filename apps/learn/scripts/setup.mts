import { readFile } from "node:fs/promises";
import pg from "pg";
import { poolConfig } from "../src/lib/db-config.ts";

// Chạy: npm run db:setup -w @edu/learn   (an toàn khi chạy lại)
const db = new pg.Client(poolConfig(true));
await db.connect();
try {
  await db.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  console.log("OK: schema learn đã sẵn sàng");
} finally {
  await db.end();
}
