import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SSO_COOKIE, ssoClearCookie, ssoMatchesPassword, ssoSetCookie, verifySso } from "@edu/auth";
import { rows } from "./db";

const SESSION = "library_session";
const SESSION_SECONDS = 7 * 86400;
const DUMMY = bcrypt.hashSync("anonymous-library-login", 10);
export type Role = "ADMIN" | "LIBRARIAN" | "READER";
export type Viewer = { id: string; name: string; role: Role; studentId: string | null; borrowerId: string | null; shared: boolean };
type SharedAccount = { id: string; fullName: string; role: Role | null; passwordHash: string; enabled: boolean; mustChangePassword: boolean; tokensValidAfter: Date | null; studentId: string | null };
type LocalAccount = { id: string; fullName: string; role: Role; passwordHash: string; active: boolean; borrowerId: string | null };
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
const cookieOptions = (maxAge: number) => ({ path: "/", httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge });
const sharedViewer = (a: SharedAccount): Viewer | null => a.enabled && a.role && !a.mustChangePassword
  ? { id: a.id, name: a.fullName, role: a.role, studentId: a.studentId, borrowerId: null, shared: true } : null;
export class LoginError extends Error {}

export async function allowsLocalAccounts() {
  const [schema] = await rows<{ standalone: boolean }>(`SELECT to_regclass('directory.student') IS NULL AS standalone`);
  return schema.standalone;
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const jar = await cookies();
  const local = jar.get(SESSION)?.value;
  if (local && await allowsLocalAccounts()) {
    const [a] = await rows<LocalAccount>(`SELECT a.* FROM library."LocalSession" s JOIN library."LocalAccount" a ON a.id=s."accountId"
      WHERE s."tokenHash"=$1 AND s."expiresAt">now() AND a.active`, [sha(local)]);
    if (a) return { id: a.id, name: a.fullName, role: a.role, studentId: null, borrowerId: a.borrowerId, shared: false };
  }
  const payload = verifySso(jar.get(SSO_COOKIE)?.value);
  if (!payload) return null;
  const [a] = await rows<SharedAccount>('SELECT * FROM library."SharedAccount" WHERE id=$1', [payload.accountId]);
  if (!a || !ssoMatchesPassword(payload, a.passwordHash) || (a.tokensValidAfter && payload.iat * 1000 < a.tokensValidAfter.getTime())) return null;
  return sharedViewer(a);
});

export const canManage = (viewer: Viewer) => viewer.role === "ADMIN" || viewer.role === "LIBRARIAN";
export function readerFilter(viewer: Viewer) {
  return { studentId: viewer.studentId, borrowerId: viewer.borrowerId };
}
export function libraryReturnTo(next: string | null | undefined) {
  if (!next?.startsWith("/") || next.startsWith("//")) return "/";
  try {
    const origin = "https://library.invalid";
    const url = new URL(next, origin);
    if (url.origin !== origin || url.pathname.startsWith("//") || /^\/login\/?$/.test(url.pathname)) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}

export async function requireViewer(next = "/") {
  const viewer = await getViewer();
  if (!viewer) redirect(next === "/" ? "/login" : `/login?next=${encodeURIComponent(libraryReturnTo(next))}`);
  return viewer;
}

export async function requireManager(next = "/") {
  const viewer = await requireViewer(next);
  if (!canManage(viewer)) redirect("/");
  return viewer;
}

export async function requireAdmin(next = "/") {
  const viewer = await requireViewer(next);
  if (viewer.role !== "ADMIN") redirect("/");
  return viewer;
}

export async function requireLocalAdmin(next: string) {
  const viewer = await requireAdmin(next);
  if (!(await allowsLocalAccounts())) redirect("/quy-che");
  return viewer;
}

export async function signIn(username: string, pass: string): Promise<void> {
  if (!username || !pass || username.length > 120 || pass.length > 200) throw new LoginError("Nhập tên đăng nhập và mật khẩu hợp lệ.");
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  const key = sha(`${username.toLowerCase()}|${ip}`);
  const [attempt] = await rows<{ attempts: number }>(`INSERT INTO library."LoginThrottle" AS t(key,attempts,"expiresAt") VALUES ($1,1,now()+interval '15 minutes')
    ON CONFLICT (key) DO UPDATE SET attempts=CASE WHEN t."expiresAt"<=now() THEN 1 ELSE t.attempts+1 END,
    "expiresAt"=CASE WHEN t."expiresAt"<=now() THEN excluded."expiresAt" ELSE t."expiresAt" END RETURNING attempts`, [key]);
  if (attempt.attempts > 8) throw new LoginError("Đã thử quá nhiều lần. Vui lòng đợi 15 phút.");
  const standalone = await allowsLocalAccounts();
  const [account] = standalone ? await rows<LocalAccount>('SELECT * FROM library."LocalAccount" WHERE username=$1', [username.toLowerCase()]) : [];
  const [shared] = standalone ? [] : await rows<SharedAccount>(`SELECT * FROM library."SharedAccount" WHERE username IN ($1,$2,$3)
    ORDER BY (username=$1) DESC LIMIT 1`, [username, username.toUpperCase(), username.toLowerCase()]);
  if (!(await bcrypt.compare(pass, account?.passwordHash ?? shared?.passwordHash ?? DUMMY))) throw new LoginError("Tên đăng nhập hoặc mật khẩu chưa đúng.");
  const jar = await cookies();
  if (account?.active) {
    const token = randomBytes(32).toString("base64url");
    await rows(`INSERT INTO library."LocalSession" ("tokenHash","accountId","expiresAt") VALUES ($1,$2,now()+interval '7 days')`, [sha(token), account.id]);
    jar.set(SESSION, token, cookieOptions(SESSION_SECONDS));
    const cleared = ssoClearCookie();
    jar.set(cleared.name, cleared.value, cleared.options);
  } else if (shared && sharedViewer(shared)) {
    const sso = ssoSetCookie(shared.id, shared.passwordHash);
    if (!sso) throw new LoginError("Chưa cấu hình SSO cho tài khoản dùng chung.");
    jar.set(SESSION, "", cookieOptions(0));
    jar.set(sso.name, sso.value, sso.options);
  } else {
    throw new LoginError("Tài khoản chưa có quyền vào Thư viện hoặc cần đổi mật khẩu trước.");
  }
  await rows('DELETE FROM library."LoginThrottle" WHERE key=$1 OR "expiresAt"<now()', [key]);
  await rows('DELETE FROM library."LocalSession" WHERE "expiresAt"<=now()');
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(SESSION)?.value;
  if (token) await rows('DELETE FROM library."LocalSession" WHERE "tokenHash"=$1', [sha(token)]);
  jar.set(SESSION, "", cookieOptions(0));
  const cleared = ssoClearCookie();
  jar.set(cleared.name, cleared.value, cleared.options);
}
