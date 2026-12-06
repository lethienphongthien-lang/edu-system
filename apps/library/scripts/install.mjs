import { readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Cần DATABASE_URL cho cơ sở dữ liệu Thư viện.');
const db = new pg.Client({ connectionString: process.env.DATABASE_URL,
  ...(process.env.LIBRARY_DB_SOCKET ? { host: process.env.LIBRARY_DB_SOCKET } : {}) });
await db.connect();
try {
  const { rows: [existing] } = await db.query(`SELECT to_regclass('edu."LibraryLoan"') AS legacy, to_regclass('library."LibraryLoan"') AS current`);
  if (existing.legacy && !existing.current) throw new Error('Cơ sở dữ liệu có kho sách EduConnect. Chạy migration chuyển kho sách trước khi cài Thư viện.');
  await db.query('BEGIN');
  for (const name of ['schema.sql', 'invariants.sql']) await db.query(await readFile(new URL(`../prisma/${name}`, import.meta.url), 'utf8'));
  await db.query('COMMIT');
  console.log('Đã cài schema Thư viện.');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally { await db.end(); }
