import { NextResponse, type NextRequest } from "next/server";
import { SSO_COOKIE, ssoSkipValue } from "@edu/auth";
import { libraryPageUrl } from "@/lib/library-app";

/** Đăng nhập một lần: chưa có phiên EduConnect nhưng có cookie cầu nối từ Cổng Đoàn thì đổi thành phiên ở /api/auth/sso. */
function wantsSsoResume(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  if (request.method !== "GET" || pathname.startsWith("/api") || pathname.startsWith("/phu-huynh") || pathname.startsWith("/tra-cuu") || request.headers.get("next-router-prefetch")) return false;
  const sso = request.cookies.get(SSO_COOKIE)?.value;
  if (!sso || request.cookies.get("educonnect_session") || !process.env.EDU_SSO_SECRET) return false;
  return request.cookies.get("educonnect_sso_skip")?.value !== ssoSkipValue(sso);
}

/** Gắn mã request (x-request-id) cho mọi yêu cầu: có trong log, trong phản hồi và trong trang lỗi để truy vết một sự cố từ đầu đến cuối. */
export function proxy(request: NextRequest) {
  if (request.method === "GET" && request.nextUrl.pathname === "/thu-vien") {
    const params = request.nextUrl.searchParams;
    const library = libraryPageUrl(params.get("tab"), params.get("q"));
    if (library) return NextResponse.redirect(library);
  }
  if (wantsSsoResume(request)) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/auth/sso";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  const incoming = request.headers.get("x-request-id");
  const requestId = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  const headers = new Headers(request.headers);
  headers.set("x-request-id", requestId);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"] };
