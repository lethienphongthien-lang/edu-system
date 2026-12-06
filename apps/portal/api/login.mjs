import { EDUCONNECT, HINT_COOKIE, SSO_COOKIE, clientHeaders, json, sameOrigin, setCookies } from "../lib/upstream.mjs";

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  let body;
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return json({ error: "bad_request" }, 400);

  let up;
  try {
    up = await fetch(`${EDUCONNECT}/api/auth/login`, { method: "POST", headers: clientHeaders(req), body: JSON.stringify({ email, password }), redirect: "manual", signal: AbortSignal.timeout(15000) });
  } catch {
    return json({ error: "unavailable" }, 502);
  }
  if (!up.ok) {
    const j = await up.json().catch(() => null);
    return json({ error: up.status === 403 ? "locked" : up.status === 429 ? "rate_limited" : up.status >= 500 ? "unavailable" : "invalid", message: up.status === 403 ? j?.error : undefined }, up.status === 401 || up.status === 403 || up.status === 429 ? up.status : up.status >= 500 ? 502 : 400);
  }
  // Chỉ lấy cookie cầu nối; phiên riêng của EduConnect thuộc host khác nên không chuyển tiếp.
  const sso = setCookies(up).find((c) => c.startsWith(`${SSO_COOKIE}=`));
  if (!sso) return json({ error: "no_sso" }, 409);
  const info = await up.json().catch(() => null);
  // Họ tên lấy từ chính phiên EduConnect vừa cấp (không tạo thêm phiên nào); phiên này không được giữ lại.
  const session = setCookies(up).find((c) => c.startsWith("educonnect_session="))?.split(";")[0];
  let name = "";
  if (session) {
    const me = await fetch(`${EDUCONNECT}/api/auth/me`, { headers: { cookie: session }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    name = typeof me?.data?.name === "string" ? me.data.name.trim().slice(0, 120) : "";
  }
  const hint = JSON.stringify({ name, email: String(info?.data?.email || email).slice(0, 254), roles: Array.isArray(info?.data?.roles) ? info.data.roles.filter((r) => typeof r === "string").slice(0, 8) : [] });
  const res = json({ ok: true });
  res.headers.append("set-cookie", sso);
  res.headers.append("set-cookie", `${HINT_COOKIE}=${encodeURIComponent(hint)}; Path=/; Max-Age=${7 * 86400}; HttpOnly; SameSite=Lax; Secure`);
  return res;
}
