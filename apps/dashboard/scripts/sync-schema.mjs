#!/usr/bin/env node
/**
 * Dashboard chỉ đọc nên dùng lại NGUYÊN schema Prisma của EduConnect (đã gồm schema "edu" và bản sao Doan* của "public").
 * Không sửa tay prisma/schema.prisma: tệp này được sinh lại từ apps/educonnect/prisma/schema.prisma mỗi lần build/dev.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "..", "educonnect", "prisma", "schema.prisma"), "utf8");
const banner = "// TỆP SINH TỰ ĐỘNG từ apps/educonnect/prisma/schema.prisma bởi scripts/sync-schema.mjs — KHÔNG SỬA TAY, KHÔNG COMMIT.\n";
mkdirSync(join(root, "prisma"), { recursive: true }); // git không lưu thư mục rỗng: bản clone mới (Vercel) chưa có prisma/
writeFileSync(join(root, "prisma", "schema.prisma"), banner + src);
console.log("dashboard: đã đồng bộ prisma/schema.prisma từ EduConnect");
