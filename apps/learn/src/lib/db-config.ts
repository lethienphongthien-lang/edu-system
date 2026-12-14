import type pg from "pg";

/** Cấu hình kết nối dùng chung với Phòng thí nghiệm ảo (cùng database, mỗi app một schema). */
function cleanUrl(raw: string) {
  const u = new URL(raw);
  u.searchParams.delete("pgbouncer");
  u.searchParams.delete("sslmode");
  return u;
}

function ssl(host: string): pg.PoolConfig["ssl"] {
  if (process.env.DB_SSL === "off" || host === "localhost" || host === "127.0.0.1") return false;
  return process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

/** DATABASE_URL (Supabase pooler) hoặc socket Unix của PostgreSQL trên máy dev, database `virtual_lab`. `direct` dùng DIRECT_URL để tạo bảng. */
export function poolConfig(direct = false): pg.PoolConfig {
  const raw = direct ? (process.env.DIRECT_URL ?? process.env.DATABASE_URL) : process.env.DATABASE_URL;
  if (raw) {
    const u = cleanUrl(raw);
    return { connectionString: u.toString(), ssl: ssl(u.hostname) };
  }
  return { host: process.env.PGHOST ?? "/var/run/postgresql", database: process.env.DB_NAME ?? "virtual_lab" };
}
