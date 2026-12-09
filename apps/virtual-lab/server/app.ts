import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import type pg from "pg";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

const COOKIE = "vlab_session";
const SESSION_DAYS = 30;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const ID = /^[a-z0-9-]{1,60}$/;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
// Băm giả để thời gian phản hồi như nhau dù email có tồn tại hay không.
const DUMMY_HASH = bcrypt.hashSync("không-ai-dùng-mật-khẩu-này", 12);

interface User {
  id: number;
  email: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const readJson = async (c: Context): Promise<Record<string, any> | null> => (await c.req.json().catch(() => null)) as Record<string, any> | null;

type Env = { Variables: { user: User } };

export function createApp(pool: pg.Pool, opts: { secureCookie?: boolean } = {}) {
  const app = new Hono<Env>();
  const secure = opts.secureCookie ?? (process.env.NODE_ENV === "production" || !!process.env.VERCEL);

  // --- giới hạn số lần thử đăng nhập/đăng ký theo địa chỉ ---
  const hits = new Map<string, { n: number; reset: number }>();
  const limited = (c: Context) => {
    const ip = c.req.header("x-forwarded-for")?.split(",")[0].trim() ?? (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming?.socket?.remoteAddress ?? "local";
    const now = Date.now();
    const h = hits.get(ip);
    if (!h || h.reset < now) return hits.set(ip, { n: 1, reset: now + 15 * 60_000 }), false;
    return ++h.n > 30;
  };

  // --- chống CSRF: yêu cầu thay đổi dữ liệu phải có header tùy chỉnh (trình duyệt không tự gửi chéo trang) ---
  app.use("/api/*", async (c, next) => {
    if (c.req.method !== "GET" && c.req.header("x-vlab") !== "1") return c.json({ error: "forbidden" }, 403);
    await next();
  });

  const startSession = async (c: Context, userId: number) => {
    const token = randomBytes(32).toString("base64url");
    await pool.query("INSERT INTO virtual_lab.sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + $3 * interval '1 day')", [sha(token), userId, SESSION_DAYS]);
    setCookie(c, COOKIE, token, { httpOnly: true, sameSite: "Lax", secure, path: "/", maxAge: SESSION_DAYS * 86400 });
  };

  const state = async (user: User) => {
    const [progress, learned] = await Promise.all([
      pool.query(
        `SELECT DISTINCT ON (experiment_id) experiment_id, score, total FROM virtual_lab.quiz_attempts WHERE user_id = $1
         ORDER BY experiment_id, score::float / total DESC, created_at DESC`,
        [user.id],
      ),
      pool.query("SELECT term FROM virtual_lab.learned_words WHERE user_id = $1", [user.id]),
    ]);
    return {
      user,
      progress: Object.fromEntries(progress.rows.map((r) => [r.experiment_id, { done: true, score: r.score, total: r.total }])),
      learned: learned.rows.map((r) => r.term as string),
    };
  };

  // --- đăng ký / đăng nhập / đăng xuất ---
  app.post("/api/auth/register", async (c) => {
    if (limited(c)) return c.json({ error: "rate_limited" }, 429);
    const b = await readJson(c);
    const name = typeof b?.name === "string" ? b.name.trim() : "";
    const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
    const password = typeof b?.password === "string" ? b.password : "";
    if (!name || name.length > 60) return c.json({ error: "invalid_name" }, 400);
    if (!EMAIL.test(email)) return c.json({ error: "invalid_email" }, 400);
    if (password.length < 8 || password.length > 72 || password.toLowerCase() === email) return c.json({ error: "weak_password" }, 400);
    const hash = await bcrypt.hash(password, 12);
    const r = await pool.query("INSERT INTO virtual_lab.users (email, name, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id", [email, name, hash]);
    if (!r.rowCount) return c.json({ error: "email_taken" }, 409);
    await startSession(c, r.rows[0].id);
    return c.json(await state({ id: r.rows[0].id, email, name }), 201);
  });

  app.post("/api/auth/login", async (c) => {
    if (limited(c)) return c.json({ error: "rate_limited" }, 429);
    const b = await readJson(c);
    const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
    const password = typeof b?.password === "string" ? b.password : "";
    const r = await pool.query("SELECT id, email, name, password_hash FROM virtual_lab.users WHERE email = $1", [email]);
    const u = r.rows[0];
    const ok = await bcrypt.compare(password.slice(0, 72), u?.password_hash ?? DUMMY_HASH);
    if (!u || !ok) return c.json({ error: "invalid_credentials" }, 401);
    await startSession(c, u.id);
    return c.json(await state({ id: u.id, email: u.email, name: u.name }));
  });

  app.post("/api/auth/logout", async (c) => {
    const token = getCookie(c, COOKIE);
    if (token) await pool.query("DELETE FROM virtual_lab.sessions WHERE token_hash = $1", [sha(token)]);
    deleteCookie(c, COOKIE, { path: "/" });
    return c.json({ ok: true });
  });

  // --- từ đây cần đăng nhập ---
  app.use("/api/*", async (c, next) => {
    if (c.req.path.startsWith("/api/auth/")) return next();
    const token = getCookie(c, COOKIE);
    if (!token) return c.json({ error: "unauthorized" }, 401);
    const r = await pool.query(
      `SELECT u.id, u.email, u.name FROM virtual_lab.sessions s JOIN virtual_lab.users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [sha(token)],
    );
    if (!r.rowCount) return c.json({ error: "unauthorized" }, 401);
    c.set("user", r.rows[0]);
    await next();
  });

  app.get("/api/me", async (c) => c.json(await state(c.get("user"))));

  app.post("/api/quiz", async (c) => {
    const b = await readJson(c);
    if (!b || !ID.test(b.experimentId ?? "") || !Number.isInteger(b?.score) || !Number.isInteger(b?.total) || b.total < 1 || b.total > 20 || b.score < 0 || b.score > b.total)
      return c.json({ error: "invalid" }, 400);
    await pool.query("INSERT INTO virtual_lab.quiz_attempts (user_id, experiment_id, score, total) VALUES ($1, $2, $3, $4)", [c.get("user").id, b.experimentId, b.score, b.total]);
    return c.json({ ok: true }, 201);
  });

  app.put("/api/vocab", async (c) => {
    const b = await readJson(c);
    const term = typeof b?.term === "string" ? b.term.trim() : "";
    if (!term || term.length > 80 || typeof b?.learned !== "boolean") return c.json({ error: "invalid" }, 400);
    const uid = c.get("user").id;
    if (b.learned) await pool.query("INSERT INTO virtual_lab.learned_words (user_id, term) VALUES ($1, $2) ON CONFLICT DO NOTHING", [uid, term]);
    else await pool.query("DELETE FROM virtual_lab.learned_words WHERE user_id = $1 AND term = $2", [uid, term]);
    return c.json({ ok: true });
  });

  app.post("/api/records", async (c) => {
    const b = await readJson(c);
    const cols = b?.columns;
    const row = b?.row;
    const okCols = Array.isArray(cols) && cols.length > 0 && cols.length <= 20 && cols.every((x: unknown) => typeof (x as { key?: unknown })?.key === "string" && typeof (x as { label?: unknown })?.label === "string");
    const okRow = row && typeof row === "object" && !Array.isArray(row) && Object.values(row).every((v) => typeof v === "number" && Number.isFinite(v)) && Object.keys(row).length <= 20;
    if (!b || !ID.test(b.experimentId ?? "") || !okCols || !okRow) return c.json({ error: "invalid" }, 400);
    await pool.query("INSERT INTO virtual_lab.measurements (user_id, experiment_id, columns, row) VALUES ($1, $2, $3, $4)", [c.get("user").id, b.experimentId, JSON.stringify(cols), JSON.stringify(row)]);
    return c.json({ ok: true }, 201);
  });

  app.get("/api/history", async (c) => {
    const uid = c.get("user").id;
    const [attempts, records] = await Promise.all([
      pool.query("SELECT experiment_id, score, total, created_at FROM virtual_lab.quiz_attempts WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100", [uid]),
      pool.query("SELECT experiment_id, columns, row, created_at FROM virtual_lab.measurements WHERE user_id = $1 ORDER BY created_at DESC LIMIT 300", [uid]),
    ]);
    return c.json({ attempts: attempts.rows, records: records.rows });
  });

  // Xóa toàn bộ dữ liệu học (giữ tài khoản).
  app.delete("/api/me/data", async (c) => {
    const uid = c.get("user").id;
    await pool.query("DELETE FROM virtual_lab.quiz_attempts WHERE user_id = $1", [uid]);
    await pool.query("DELETE FROM virtual_lab.learned_words WHERE user_id = $1", [uid]);
    await pool.query("DELETE FROM virtual_lab.measurements WHERE user_id = $1", [uid]);
    return c.json({ ok: true });
  });

  // Xóa tài khoản và mọi dữ liệu liên quan.
  app.delete("/api/me", async (c) => {
    await pool.query("DELETE FROM virtual_lab.users WHERE id = $1", [c.get("user").id]);
    deleteCookie(c, COOKIE, { path: "/" });
    return c.json({ ok: true });
  });

  app.notFound((c) => (c.req.path.startsWith("/api/") ? c.json({ error: "not_found" }, 404) : c.text("Not found", 404)));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "server_error" }, 500);
  });

  return app;
}
