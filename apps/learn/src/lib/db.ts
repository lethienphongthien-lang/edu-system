import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { poolConfig } from "./db-config";

const g = globalThis as unknown as { learnPool?: Pool };
export const pool = g.learnPool ?? new Pool({ ...poolConfig(), max: process.env.VERCEL ? 2 : 10, options: "-c timezone=UTC" });
if (process.env.NODE_ENV !== "production") g.learnPool = pool;

export async function rows<T extends QueryResultRow>(sql: string, values: unknown[] = []) {
  return (await pool.query<T>(sql, values)).rows;
}
export async function one<T extends QueryResultRow>(sql: string, values: unknown[] = []) {
  return (await rows<T>(sql, values))[0] ?? null;
}
export async function transaction<T>(run: (tx: PoolClient) => Promise<T>) {
  const tx = await pool.connect();
  try { await tx.query("BEGIN"); const r = await run(tx); await tx.query("COMMIT"); return r; }
  catch (e) { await tx.query("ROLLBACK"); throw e; }
  finally { tx.release(); }
}
