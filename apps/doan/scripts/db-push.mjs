// Chạy `prisma db push` có thử lại: DB gói nhỏ có thể tạm hết kết nối khi các instance đang chạy giữ pool.
import { spawnSync } from "node:child_process";

// Prisma cần DIRECT_URL (kết nối trực tiếp, không qua pooler) để tạo/cập nhật bảng.
// Nếu chưa đặt thì dùng chung DATABASE_URL (trường hợp chưa dùng pooler).
import { readFileSync } from "node:fs";
const fromFile = {};
try {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) fromFile[m[1]] = m[2].replace(/^"|"$/g, "");
  }
} catch {}
const get = (k) => process.env[k] || fromFile[k];
const env = { ...process.env, DIRECT_URL: get("DIRECT_URL") || get("DATABASE_URL") };

// Khi DB đã chuyển sang Danh bạ dùng chung (schema `directory`), Member/Department/Class là view do migration
// của EduConnect quản lý. `prisma db push` sẽ cố tạo lại chúng và đòi --accept-data-loss, nên bỏ qua bước này.
const probe = spawnSync(process.execPath, ["-e",
  `const {PrismaClient}=require("@prisma/client");const d=new PrismaClient({datasourceUrl:process.env.DIRECT_URL});` +
  `d.$queryRawUnsafe("select to_regclass('directory.student') is not null as shared").then(r=>{console.log(r[0].shared?"SHARED":"OWN")}).catch(()=>console.log("OWN")).finally(()=>d.$disconnect())`],
  { encoding: "utf8", env });
if ((probe.stdout ?? "").includes("SHARED")) {
  console.log("[db-push] DB dùng Danh bạ dùng chung: bỏ qua prisma db push (schema do migration quản lý).");
  const install = spawnSync(process.execPath, ["scripts/install-officers.mjs"], { stdio: "inherit", env });
  if (install.status) process.exit(install.status);
  process.exit(spawnSync(process.execPath, ["scripts/install-transfer-requests.mjs"], { stdio: "inherit", env }).status ?? 1);
}

const MAX = 6;
for (let i = 1; i <= MAX; i++) {
  const r = spawnSync("npx", ["prisma", "db", "push", "--skip-generate"], { encoding: "utf8", env, shell: process.platform === "win32" });
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  if (r.status === 0) {
    const install = spawnSync(process.execPath, ["scripts/install-officers.mjs"], { stdio: "inherit", env });
    if (install.status) process.exit(install.status);
    process.exit(spawnSync(process.execPath, ["scripts/install-transfer-requests.mjs"], { stdio: "inherit", env }).status ?? 1);
  }
  const busy = /too many connections|Schema engine error|timed out/i.test((r.stdout ?? "") + (r.stderr ?? ""));
  if (!busy || i === MAX) process.exit(r.status ?? 1);
  console.log(`[db-push] DB bận, thử lại lần ${i + 1}/${MAX} sau 15 giây...`);
  await new Promise((res) => setTimeout(res, 15000));
}
