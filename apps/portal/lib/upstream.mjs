// Cổng này không có DB và không giữ khoá ký: chỉ chuyển tiếp tới EduConnect (nơi cấp cookie cầu nối edu_sso).
export const EDUCONNECT = (process.env.EDUCONNECT_URL || "https://daotao.sonhahub.cloud").replace(/\/+$/, "");
export const SSO_COOKIE = "edu_sso";
export const HINT_COOKIE = "edufactory_user";

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

export function readCookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return m ? m[1] : null;
}

/** Chặn gọi chéo trang (CSRF): chỉ nhận yêu cầu cùng nguồn. */
export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") || req.headers.get("host"));
  } catch {
    return false;
  }
}

export function clientHeaders(req) {
  const h = { "content-type": "application/json", "user-agent": req.headers.get("user-agent") || "edufactory-portal" };
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip");
  if (ip) { h["x-forwarded-for"] = ip; h["x-real-ip"] = ip; }
  return h;
}

export function setCookies(res) {
  return typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
}
