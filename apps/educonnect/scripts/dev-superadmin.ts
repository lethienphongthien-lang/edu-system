/**
 * Tạo tài khoản quản trị tối cao DÙNG THỬ cho máy dev: đăng nhập được cả Cổng Đoàn, EduConnect và Dashboard.
 *   DATABASE_URL=postgresql://...localhost... npx tsx scripts/dev-superadmin.ts
 * Mật khẩu yếu và công khai trong repo, nên script TỪ CHỐI chạy nếu database không phải localhost.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const USERNAME = "superadmin";
const PASSWORD = "superadmin@2026";

const url = process.env.DATABASE_URL ?? "";
const host = (() => { try { return new URL(url.replace(/^postgres(ql)?:/, "http:")).hostname; } catch { return ""; } })();
if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error(`Từ chối: DATABASE_URL không phải localhost (host="${host}"). Tài khoản này chỉ dành cho máy dev.`);
  process.exit(1);
}

async function main() {
const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(PASSWORD, 10);
const account = await prisma.doanUser.upsert({
  where: { username: USERNAME },
  update: { passwordHash, role: "ADMIN", superAdmin: true, status: "ACTIVE", mustChangePassword: false },
  create: { username: USERNAME, passwordHash, fullName: "Quản trị tối cao", role: "ADMIN", superAdmin: true, status: "ACTIVE", mustChangePassword: false },
});
await prisma.user.upsert({
  where: { accountId: account.id },
  update: { roles: ["ADMIN"], isActive: true },
  create: { accountId: account.id, email: "superadmin@local.test", roles: ["ADMIN"] },
});
console.log(`✓ ${USERNAME} / ${PASSWORD}: Cổng Đoàn (quản trị tối cao), EduConnect (ADMIN), Dashboard.`);
await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
