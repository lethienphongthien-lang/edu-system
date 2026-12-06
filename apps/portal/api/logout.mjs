import { EDUCONNECT, HINT_COOKIE, SSO_COOKIE, clientHeaders, json, readCookie, sameOrigin, setCookies } from "../lib/upstream.mjs";

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const res = json({ ok: true });
  const sso = readCookie(req, SSO_COOKIE);
  if (sso) {
    // EduConnect trả về Set-Cookie xoá edu_sso đúng domain/path; chuyển nguyên cho trình duyệt.
    const up = await fetch(`${EDUCONNECT}/api/auth/logout`, { method: "POST", headers: { ...clientHeaders(req), cookie: `${SSO_COOKIE}=${sso}` }, redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
    const clear = up ? setCookies(up).find((c) => c.startsWith(`${SSO_COOKIE}=`)) : null;
    const domain = process.env.SSO_COOKIE_DOMAIN || ".sonhahub.cloud";
    res.headers.append("set-cookie", clear || `${SSO_COOKIE}=; Domain=${domain}; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`);
  }
  res.headers.append("set-cookie", `${HINT_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`);
  return res;
}
