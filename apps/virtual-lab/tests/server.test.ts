import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../server/app.ts";
import { createPool } from "../server/db.ts";
import { ensureDatabase } from "../server/setup.ts";

const DB = "virtual_lab_test";
let pool: ReturnType<typeof createPool>;
let app: ReturnType<typeof createApp>;
let available = true;
const email = `hs-${Date.now()}@example.com`;
let cookie = "";

const call = (path: string, method = "GET", body?: unknown, withCookie = true, csrf = true) =>
  app.request(path, {
    method,
    headers: { "content-type": "application/json", ...(csrf ? { "x-vlab": "1" } : {}), ...(withCookie && cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

before(async () => {
  try {
    await ensureDatabase(DB);
    pool = createPool(DB);
    app = createApp(pool);
  } catch {
    available = false; // không có PostgreSQL: bỏ qua các test tích hợp
  }
});
after(async () => {
  if (available) {
    await pool.query("DELETE FROM virtual_lab.users WHERE email LIKE 'hs-%@example.com'");
    await pool.end();
  }
});

test("đăng ký, đăng nhập, lưu tiến độ và xem lịch sử", async (t) => {
  if (!available) return t.skip("không có PostgreSQL");

  assert.equal((await call("/api/me", "GET", undefined, false)).status, 401);

  const reg = await call("/api/auth/register", "POST", { name: "  Lan  ", email: email.toUpperCase(), password: "matkhau-dai-123" }, false);
  assert.equal(reg.status, 201);
  const setCookie = reg.headers.get("set-cookie") ?? "";
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  cookie = setCookie.split(";")[0];
  assert.equal((await reg.json()).user.name, "Lan");

  assert.equal((await call("/api/auth/register", "POST", { name: "Lan", email, password: "matkhau-dai-123" }, false)).status, 409);

  assert.equal((await call("/api/quiz", "POST", { experimentId: "nem-xien", score: 2, total: 3 })).status, 201);
  assert.equal((await call("/api/quiz", "POST", { experimentId: "nem-xien", score: 3, total: 3 })).status, 201);
  assert.equal((await call("/api/quiz", "POST", { experimentId: "nem-xien", score: 5, total: 3 })).status, 400);
  assert.equal((await call("/api/vocab", "PUT", { term: "projectile", learned: true })).status, 200);
  assert.equal((await call("/api/records", "POST", { experimentId: "nem-xien", columns: [{ key: "v0", label: "v₀" }], row: { v0: 20 } })).status, 201);
  assert.equal((await call("/api/records", "POST", { experimentId: "nem-xien", columns: [{ key: "v0", label: "v₀" }], row: { v0: "x" } })).status, 400);

  const me = await (await call("/api/me")).json();
  assert.deepEqual(me.progress["nem-xien"], { done: true, score: 3, total: 3 }); // giữ điểm cao nhất
  assert.deepEqual(me.learned, ["projectile"]);

  const h = await (await call("/api/history")).json();
  assert.equal(h.attempts.length, 2);
  assert.equal(h.records[0].row.v0, 20);

  await call("/api/vocab", "PUT", { term: "projectile", learned: false });
  assert.deepEqual((await (await call("/api/me")).json()).learned, []);

  // đăng xuất thì phiên mất hiệu lực
  await call("/api/auth/logout", "POST");
  assert.equal((await call("/api/me")).status, 401);

  const login = await call("/api/auth/login", "POST", { email, password: "matkhau-dai-123" }, false);
  assert.equal(login.status, 200);
  cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
  assert.equal((await call("/api/me")).status, 200);
});

test("từ chối đầu vào xấu", async (t) => {
  if (!available) return t.skip("không có PostgreSQL");
  assert.equal((await call("/api/auth/register", "POST", { name: "A", email: "khong-hop-le", password: "matkhau-dai-123" }, false)).status, 400);
  assert.equal((await call("/api/auth/register", "POST", { name: "A", email: "x@example.com", password: "ngan" }, false)).status, 400);
  assert.equal((await call("/api/auth/register", "POST", { name: "", email: "x@example.com", password: "matkhau-dai-123" }, false)).status, 400);
  assert.equal((await call("/api/auth/login", "POST", { email, password: "sai-mat-khau" }, false)).status, 401);
  assert.equal((await call("/api/auth/login", "POST", { email: "khong-ton-tai@example.com", password: "sai-mat-khau" }, false)).status, 401);
});

test("thiếu header chống CSRF thì bị chặn", async (t) => {
  if (!available) return t.skip("không có PostgreSQL");
  assert.equal((await call("/api/quiz", "POST", { experimentId: "nem-xien", score: 1, total: 3 }, true, false)).status, 403);
});

test("xóa dữ liệu học và xóa tài khoản", async (t) => {
  if (!available) return t.skip("không có PostgreSQL");
  assert.equal((await call("/api/me/data", "DELETE")).status, 200);
  const me = await (await call("/api/me")).json();
  assert.deepEqual(me.progress, {});
  assert.equal((await call("/api/me", "DELETE")).status, 200);
  assert.equal((await call("/api/me")).status, 401);
  const gone = await pool.query("SELECT 1 FROM virtual_lab.users WHERE email = $1", [email]);
  assert.equal(gone.rowCount, 0);
});
