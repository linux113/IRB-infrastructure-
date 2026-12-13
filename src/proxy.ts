import { NextResponse, type NextRequest } from "next/server";

const isProd = process.env.NODE_ENV === "production";
const COOKIE = process.env.COOKIE_SECURE ? (process.env.COOKIE_SECURE === "true" ? "__Host-irb_session" : "irb_session") : isProd ? "__Host-irb_session" : "irb_session";

function csp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isProd ? "" : " 'unsafe-eval'"}`,
    // Production: <style> elements need the per-request nonce; only inline style ATTRIBUTES (React style props from
    // Framer Motion / next/image / R3F canvas sizing) stay allowed. Dev keeps 'unsafe-inline' for HMR style injection.
    ...(isProd ? [`style-src 'self' 'nonce-${nonce}'`, "style-src-attr 'unsafe-inline'"] : ["style-src 'self' 'unsafe-inline'"]),
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // HTTPS enforcement (behind a trusted TLS-terminating proxy only).
  if (isProd && process.env.TRUST_PROXY === "true" && req.headers.get("x-forwarded-proto") === "http") {
    const url = req.nextUrl.clone(); url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }

  // Cheap edge gate. The authoritative check is ALWAYS server-side in each handler (lib/auth.guard).
  const hasSession = req.cookies.has(COOKIE);
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !hasSession) {
    const url = req.nextUrl.clone(); url.pathname = "/admin/login"; url.search = "";
    return NextResponse.redirect(url, 307);
  }
  if (pathname.startsWith("/api/admin") && pathname !== "/api/admin/auth/login" && !hasSession) {
    return Response.json({ error: "Authentication required" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const nonce = btoa(crypto.randomUUID());
  const policy = csp(nonce);
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", policy);
  if (isProd) res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:png|jpg|jpeg|svg|webp|avif|ico)$).*)" }],
};
