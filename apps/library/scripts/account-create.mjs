import bcrypt from 'bcryptjs';
import pg from 'pg';

const username = process.argv[2]?.trim().toLowerCase();
const fullName = process.argv.slice(3).join(' ').trim() || 'Quản trị Thư viện';
const password = process.env.LIBRARY_ACCOUNT_PASSWORD;
if (!process.env.DATABASE_URL || !username || !/^[\w.-]{3,80}$/.test(username) || !password || password.length < 12 || Buffer.byteLength(password) > 72) {
  throw new Error('Dùng DATABASE_URL và LIBRARY_ACCOUNT_PASSWORD (12 ký tự trở lên, tối đa 72 byte) với npm run account:create -- <tên đăng nhập> <họ tên>.');
}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL,
  ...(process.env.LIBRARY_DB_SOCKET ? { host: process.env.LIBRARY_DB_SOCKET } : {}) });
await db.connect();
try {
  const { rows: [schema] } = await db.query("SELECT to_regclass('directory.student') IS NULL AS standalone");
  if (!schema.standalone) throw new Error('Tài khoản tích hợp được cấp từ hệ thống dùng chung.');
  await db.query(`INSERT INTO library."LocalAccount" (username,"passwordHash","fullName",role) VALUES ($1,$2,$3,'ADMIN')`,
    [username, await bcrypt.hash(password, 12), fullName]);
  console.log('Đã tạo quản trị viên Thư viện.');
} finally { await db.end(); }
