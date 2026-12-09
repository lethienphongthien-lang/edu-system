import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { adminUrl, poolConfig } from "./db.ts";

const DB_NAME = /^[a-z][a-z0-9_]{0,40}$/;

/** Tạo database (khi chạy bằng socket dev) rồi áp schema. An toàn khi chạy lại. */
export async function ensureDatabase(name = process.env.DB_NAME ?? "virtual_lab") {
  if (!DB_NAME.test(name)) throw new Error(`Tên database không hợp lệ: ${name}`);
  if (!adminUrl()) {
    const admin = new pg.Client({ ...poolConfig("postgres") });
    await admin.connect();
    try {
      const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
      if (!rowCount) await admin.query(`CREATE DATABASE ${name}`);
    } finally {
      await admin.end();
    }
  }
  const db = new pg.Client({ ...poolConfig(name, true) });
  await db.connect();
  try {
    await db.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  } finally {
    await db.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await ensureDatabase();
  console.log("Đã sẵn sàng schema virtual_lab trên", adminUrl() ? new URL(adminUrl()!).hostname : process.env.DB_NAME ?? "virtual_lab");
}
