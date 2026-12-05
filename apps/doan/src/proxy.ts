import { NextResponse, type NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { SSO_COOKIE, renewSso, ssoSkipValue } from "@edu/auth";

const SESSION_DAYS = 30; // khớp với src/lib/auth/session.ts

/** Phiên trượt: mỗi lần truy cập, nếu token đã quá 1 ngày tuổi thì cấp lại để người dùng đang dùng không bị đăng xuất. */
async function renewSession(req: NextRequest, res: NextResponse) {
  const token = req.cookies.get("doan_session")?.value;
  const secret = process.env.AUTH_SECRET;
  if (!token || !secret || secret.length < 32) return res;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (!payload.sub || !payload.iat || Date.now() / 1000 - payload.iat < 86400) return res;
    const fresh = await new SignJWT(payload.sso ? { sso: 1 } : {}).setProtectedHeader({ alg: "HS256" }).setSubject(payload.sub).setIssuedAt().setExpirationTime(`${SESSION_DAYS}d`).sign(new TextEncoder().encode(secret));
    res.cookies.set("doan_session", fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 24 * 3600 });
    // Gia hạn cookie cầu nối đăng nhập một lần cùng nhịp với phiên (giữ nguyên thời điểm cấp).
    const sso = renewSso(req.cookies.get(SSO_COOKIE)?.value);
    if (sso) {
      const domain = process.env.SSO_COOKIE_DOMAIN?.trim();
      res.cookies.set(SSO_COOKIE, sso, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 7 * 24 * 3600, ...(domain ? { domain } : {}) });
    }
  } catch { /* token hỏng/hết hạn: để server xử lý */ }
  return res;
}

// Lớp chặn nhanh: chưa có cookie phiên thì chuyển về đăng nhập.
// Xác thực/ủy quyền thật sự luôn được kiểm tra ở server (requireUser / requireRole / actions).
const PUBLIC_PREFIXES = ["/login", "/dang-ky", "/forgot-password", "/gioi-thieu", "/ke-hoach", "/tin-tuc", "/tinh-nguyen", "/thong-bao", "/cau-chuyen-dep", "/tro-choi", "/on-thi-gplx", "/dinh-huong-nghe-nghiep", "/tai-lieu-sinh-hoat", "/lich-cong-tac", "/bao-cao-chi-doan", "/thi-dua", "/bai-viet", "/tim-kiem", "/gop-y", "/confession", "/api/cron", "/robots.txt", "/sitemap.xml", "/indexnow.txt"];

/**
 * Đăng nhập một lần: chưa có phiên Đoàn nhưng có cookie cầu nối từ EduConnect thì chuyển qua /api/sso/resume để đổi thành phiên.
 * Cookie đã từng bị từ chối (cùng giá trị) thì không thử lại, tránh chuyển hướng lặp.
 */
function wantsSsoResume(req: NextRequest): boolean {
  if (req.method !== "GET" || req.nextUrl.pathname.startsWith("/api") || req.headers.get("next-router-prefetch")) return false;
  const sso = req.cookies.get(SSO_COOKIE)?.value;
  if (!sso || req.cookies.get("doan_session") || !process.env.EDU_SSO_SECRET) return false;
  return req.cookies.get("doan_sso_skip")?.value !== ssoSkipValue(sso);
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/api/sso/resume") return NextResponse.next();
  if (wantsSsoResume(req)) {
    const url = req.nextUrl.clone();
    url.pathname = "/api/sso/resume";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  // Trang chủ và các trang công khai không cần đăng nhập.
  if (pathname === "/" || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  if (!req.cookies.get("doan_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return renewSession(req, NextResponse.next());
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|api/upload|.*\\.(?:png|jpg|jpeg|svg|webp|ico|wav|html)$).*)"] };
