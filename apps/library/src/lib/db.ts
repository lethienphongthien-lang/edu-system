import { defaults, Pool, types, type PoolClient, type QueryResultRow } from "pg";

// The migrated EduConnect columns store UTC without an explicit offset.
defaults.parseInputDatesAsUTC = true;
types.setTypeParser(1114, (value) => new Date(value.replace(" ", "T") + "Z"));
types.setTypeParser(1082, (value) => value);
const instances = globalThis as unknown as { libraryPool?: Pool };
export const pool = instances.libraryPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 6,
  options: "-c timezone=UTC",
  ...(process.env.LIBRARY_DB_SOCKET ? { host: process.env.LIBRARY_DB_SOCKET } : {}),
});
if (process.env.NODE_ENV !== "production") instances.libraryPool = pool;

export async function rows<T extends QueryResultRow>(sql: string, values: unknown[] = []) {
  return (await pool.query<T>(sql, values)).rows;
}

export async function transaction<T>(run: (tx: PoolClient) => Promise<T>) {
  const tx = await pool.connect();
  try {
    await tx.query("BEGIN");
    const result = await run(tx);
    await tx.query("COMMIT");
    return result;
  } catch (error) {
    await tx.query("ROLLBACK");
    throw error;
  } finally {
    tx.release();
  }
}
