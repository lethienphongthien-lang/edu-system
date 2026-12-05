import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Cookie "cầu nối" đăng nhập một lần giữa Cổng Đoàn và EduConnect.
 * Chỉ chứa id tài khoản dùng chung (public."User".id) và dấu vết mật khẩu; KHÔNG thay thế phiên riêng của từng app.
 * Mỗi app tự đổi cookie này thành phiên của mình sau khi kiểm tra lại tài khoản trong DB.
 * Không đặt EDU_SSO_SECRET thì SSO tắt và hai app đăng nhập riêng như trước.
 */
export const SSO_COOKIE = "edu_sso";
export const SSO_DAYS = 7;
/** Trần tuyệt đối kể từ lúc đăng nhập, dù phiên được gia hạn. */
export const SSO_MAX_DAYS = 30;

export type SsoPayload = { accountId: string; ct: string; iat: number; exp: number };
export type CookieSpec = { name: string; value: string; options: { httpOnly: true; sameSite: "lax"; secure: boolean; path: "/"; maxAge: number; domain?: string } };

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

function secret(): string | null {
  const s = process.env.EDU_SSO_SECRET;
  return s && s.length >= 32 ? s : null;
}

export function ssoEnabled(): boolean {
  return secret() !== null;
}

function mac(data: string, key: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

/** Dấu vết mật khẩu: đổi mật khẩu thì cookie cũ không còn đổi được thành phiên. */
function passwordTag(passwordHash: string, key: string): string {
  return mac(`pw:${passwordHash}`, key).toString("hex");
}

function encode(p: SsoPayload, key: string): string {
  const body = b64(JSON.stringify(p));
  return `${body}.${b64(mac(body, key))}`;
}

const nowSec = () => Math.floor(Date.now() / 1000);

export function signSso(accountId: string, passwordHash: string, iat = nowSec()): string | null {
  const key = secret();
  if (!key) return null;
  return encode({ accountId, ct: passwordTag(passwordHash, key), iat, exp: Math.min(nowSec() + SSO_DAYS * 86400, iat + SSO_MAX_DAYS * 86400) }, key);
}

export function verifySso(token: string | undefined | null): SsoPayload | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = mac(body, key);
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SsoPayload;
    if (typeof p.accountId !== "string" || typeof p.ct !== "string" || typeof p.iat !== "number" || typeof p.exp !== "number") return null;
    return p.exp > nowSec() ? p : null;
  } catch {
    return null;
  }
}

/** Gia hạn hạn dùng nhưng GIỮ NGUYÊN iat, để "đăng xuất mọi nơi" (so với iat) vẫn có hiệu lực. */
export function renewSso(token: string | undefined | null): string | null {
  const key = secret();
  const p = verifySso(token);
  if (!key || !p) return null;
  return encode({ ...p, exp: Math.min(nowSec() + SSO_DAYS * 86400, p.iat + SSO_MAX_DAYS * 86400) }, key);
}

export function ssoMatchesPassword(p: SsoPayload, passwordHash: string): boolean {
  const key = secret();
  if (!key) return false;
  const a = Buffer.from(p.ct, "hex");
  const b = Buffer.from(passwordTag(passwordHash, key), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function cookieOptions(maxAge: number): CookieSpec["options"] {
  const domain = process.env.SSO_COOKIE_DOMAIN?.trim();
  return { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge, ...(domain ? { domain } : {}) };
}

/** Cookie cần đặt sau khi đăng nhập (null nếu SSO tắt). */
export function ssoSetCookie(accountId: string, passwordHash: string): CookieSpec | null {
  const value = signSso(accountId, passwordHash);
  return value ? { name: SSO_COOKIE, value, options: cookieOptions(SSO_DAYS * 86400) } : null;
}

/** Cookie xóa khi đăng xuất; phải cùng domain/path mới xóa được. */
export function ssoClearCookie(): CookieSpec {
  return { name: SSO_COOKIE, value: "", options: cookieOptions(0) };
}

/** Giá trị đánh dấu "cookie SSO này đã thử mà app không nhận", để không chuyển hướng lặp lại. Đổi cookie SSO thì tự hết tác dụng. */
export function ssoSkipValue(token: string): string {
  return token.slice(-16);
}

/** Chỉ cho chuyển tới đường dẫn nội bộ; chặn "//host" và "/\host". */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/login/")) return fallback;
  return next;
}
