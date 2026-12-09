import pg from "pg";

/** Bỏ tham số của Prisma/Supabase mà thư viện pg không hiểu (pgbouncer, sslmode). */
function cleanUrl(raw: string) {
  const u = new URL(raw);
  u.searchParams.delete("pgbouncer");
  u.searchParams.delete("sslmode");
  return u;
}

function ssl(host: string): pg.PoolConfig["ssl"] {
  if (process.env.DB_SSL === "off" || host === "localhost" || host === "127.0.0.1") return false;
  // Có DB_SSL_CA (PEM) thì xác minh chứng chỉ chặt; không thì chỉ mã hóa kết nối (Supabase dùng CA riêng).
  return process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

/** URL dùng để đổi cấu trúc bảng (session mode, cổng 5432): DIRECT_URL nếu có, không thì DATABASE_URL. */
export const adminUrl = () => process.env.DIRECT_URL ?? process.env.DATABASE_URL;

/**
 * DATABASE_URL (production, pooler của Supabase) hoặc socket Unix của PostgreSQL trên máy dev
 * (đăng nhập bằng tài khoản hệ thống). `direct` dùng DIRECT_URL cho việc tạo bảng.
 */
export function poolConfig(database = process.env.DB_NAME ?? "virtual_lab", direct = false): pg.PoolConfig {
  const raw = direct ? adminUrl() : process.env.DATABASE_URL;
  if (raw) {
    const u = cleanUrl(raw);
    return { connectionString: u.toString(), ssl: ssl(u.hostname) };
  }
  return { host: process.env.PGHOST ?? "/var/run/postgresql", database };
}

// Trên serverless mỗi bản chạy giữ ít kết nối thôi: pooler của Supabase đã gom kết nối thật.
export const createPool = (database?: string) => new pg.Pool({ ...poolConfig(database), max: process.env.VERCEL ? 2 : 10 });
