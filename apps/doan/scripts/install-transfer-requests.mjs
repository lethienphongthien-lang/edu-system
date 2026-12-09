// Bảo đảm bảng TransferRequest tồn tại và có chỉ mục "một yêu cầu đang chờ cho mỗi đoàn viên".
// - DB riêng: `prisma db push` đã tạo bảng từ schema.prisma; script này chỉ thêm chỉ mục từng phần (Prisma không khai báo được).
// - DB dùng Danh bạ dùng chung (Member là view): `db push` bị bỏ qua nên script tạo luôn bảng, không có khóa ngoại tới Member.
// Mọi câu lệnh đều idempotent nên chạy ở mỗi lần deploy cũng an toàn.
import { PrismaClient } from "@prisma/client";
try { process.loadEnvFile(".env"); } catch (e) { if (e.code !== "ENOENT") throw e; }

export const STATEMENTS = [
  `DO $$ BEGIN CREATE TYPE public."TransferStatus" AS ENUM ('PENDING','APPROVED','REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `CREATE TABLE IF NOT EXISTS public."TransferRequest" (
     "id" TEXT NOT NULL,
     "memberId" TEXT NOT NULL,
     "destination" TEXT NOT NULL,
     "status" public."TransferStatus" NOT NULL DEFAULT 'PENDING',
     "reviewedById" TEXT,
     "reviewedAt" TIMESTAMP(3),
     "rejectReason" TEXT,
     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
     CONSTRAINT "TransferRequest_pkey" PRIMARY KEY ("id")
   )`,
  `CREATE INDEX IF NOT EXISTS "TransferRequest_status_createdAt_idx" ON public."TransferRequest"("status", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "TransferRequest_memberId_status_idx" ON public."TransferRequest"("memberId", "status")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "TransferRequest_one_pending_per_member" ON public."TransferRequest"("memberId") WHERE "status" = 'PENDING'`,
];

const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_POOLED_URL || process.env.DATABASE_URL });
try {
  for (const stmt of STATEMENTS) await db.$executeRawUnsafe(stmt);
  console.log("Bảng chuyển sinh hoạt Đoàn đã sẵn sàng.");
} finally {
  await db.$disconnect();
}
