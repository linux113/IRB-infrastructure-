import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import config from "../../next.config";

const r = (path: string, cookie?: string) => new NextRequest(`http://localhost:3000${path}`, { headers: cookie ? { cookie } : {} });

describe("security headers & edge gate", () => {
  it("emits a strict, nonce-based CSP that differs per request", () => {
    const a = proxy(r("/")), b = proxy(r("/"));
    const csp = a.headers.get("content-security-policy")!;
    for (const d of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'"]) expect(csp).toContain(d);
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(csp).not.toContain("*");
    expect(csp).not.toBe(b.headers.get("content-security-policy"));
  });
  it("next.config applies nosniff, frame, referrer, permissions headers globally", async () => {
    const rules = await config.headers!();
    const all = Object.fromEntries(rules.find((x) => x.source === "/:path*")!.headers.map((h) => [h.key.toLowerCase(), h.value]));
    expect(all["x-content-type-options"]).toBe("nosniff");
    expect(all["x-frame-options"]).toBe("DENY");
    expect(all["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(all["permissions-policy"]).toContain("camera=()");
    expect(config.poweredByHeader).toBe(false);
  });
  it("redirects unauthenticated /admin traffic to login and 401s the admin API (edge gate)", () => {
    const a = proxy(r("/admin/news"));
    expect(a.status).toBe(307); expect(a.headers.get("location")).toContain("/admin/login");
    const b = proxy(r("/api/admin/users"));
    expect(b.status).toBe(401);
    expect(proxy(r("/admin/login")).status).toBe(200);
  });
});

describe("encryption at rest", () => {
  it("round-trips, and rejects tampered or truncated GCM tags (SAST finding SG-01)", async () => {
    const { encrypt, decrypt } = await import("@/lib/crypto");
    const enc = encrypt("JBSWY3DPEHPK3PXP");
    expect(decrypt(enc)).toBe("JBSWY3DPEHPK3PXP");
    const [v, iv, tag, ct] = enc.split(".");
    expect(() => decrypt([v, iv, tag.slice(0, 8), ct].join("."))).toThrow(); // truncated tag
    const flipped = Buffer.from(ct, "base64url"); flipped[0] ^= 1;
    expect(() => decrypt([v, iv, tag, flipped.toString("base64url")].join("."))).toThrow(); // tampered
  });
});

describe("production CSP (SA-005)", () => {
  it("style elements are nonce-only; only inline style attributes remain allowed; no eval", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.resetModules();
    const { proxy: prodProxy } = await import("@/proxy");
    const csp = prodProxy(r("/"))!.headers.get("content-security-policy")!;
    vi.unstubAllEnvs(); vi.resetModules();
    expect(csp).toMatch(/(^|; )style-src 'self' 'nonce-[^']+'(;|$)/);
    expect(csp).not.toMatch(/(^|; )style-src [^;]*'unsafe-inline'/);
    expect(csp).toContain("style-src-attr 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("upgrade-insecure-requests");
  });
});
