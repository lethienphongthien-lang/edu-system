import { HINT_COOKIE, SSO_COOKIE, json, readCookie } from "../lib/upstream.mjs";

// Chỉ cho trang biết "có cookie đăng nhập hay chưa" để đổi giao diện. Quyền thật do từng ứng dụng kiểm tra.
export async function GET(req) {
  if (!readCookie(req, SSO_COOKIE)) {
    const res = json({ signedIn: false });
    if (readCookie(req, HINT_COOKIE)) res.headers.append("set-cookie", `${HINT_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`);
    return res;
  }
  let user = null;
  try {
    const raw = readCookie(req, HINT_COOKIE);
    const h = raw ? JSON.parse(decodeURIComponent(raw)) : null;
    if (h && typeof h.email === "string") user = { name: typeof h.name === "string" ? h.name : "", email: h.email, roles: Array.isArray(h.roles) ? h.roles.filter((r) => typeof r === "string") : [] };
  } catch { /* cookie cũ hoặc hỏng: bỏ qua */ }
  return json({ signedIn: true, user });
}
