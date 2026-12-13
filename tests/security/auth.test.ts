import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PASSWORD, cookieFrom, getDb, login, makeUser, req, reset } from "../helpers";
import { POST as loginPost } from "@/app/api/admin/auth/login/route";
import { POST as mfaPost } from "@/app/api/admin/auth/mfa/verify/route";
import { GET as enrollGet, POST as enrollPost } from "@/app/api/admin/auth/mfa/enroll/route";
import { POST as logoutPost } from "@/app/api/admin/auth/logout/route";
import { GET as meGet } from "@/app/api/admin/auth/me/route";
import { GET as usersGet } from "@/app/api/admin/users/route";
import { POST as pwPost } from "@/app/api/admin/auth/password/route";
import { totpAt, verifyTotp, generateTotpSecret } from "@/lib/totp";
import { passwordProblems } from "@/lib/passwords";

let admin: Awaited<ReturnType<typeof makeUser>>;
beforeAll(async () => { admin = await makeUser("admin@example.test", "admin"); });
beforeEach(() => reset());

describe("authentication", () => {
  it("stores passwords as Argon2id hashes, never plaintext", () => {
    const row = getDb().prepare("SELECT password_hash FROM users WHERE email=?").get(admin.email) as { password_hash: string };
    expect(row.password_hash.startsWith("$argon2id$")).toBe(true);
    expect(row.password_hash).not.toContain(PASSWORD);
  });
  it("stores TOTP secrets encrypted at rest", () => {
    const row = getDb().prepare("SELECT totp_secret_enc FROM users WHERE email=?").get(admin.email) as { totp_secret_enc: string };
    expect(row.totp_secret_enc.startsWith("v1.")).toBe(true);
    expect(row.totp_secret_enc).not.toContain(admin.secret);
  });
  it("returns an identical generic error for unknown user and wrong password (no enumeration)", async () => {
    const a = await loginPost(req("/api/admin/auth/login", { body: { email: "nobody@example.test", password: "x".repeat(14) } }));
    const b = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: "wrong-password-123" } }));
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect(await a.json()).toEqual(await b.json());
  });
  it("issues an HttpOnly, SameSite=Strict cookie and a pre-MFA session that cannot reach admin APIs", async () => {
    const r = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
    const sc = r.headers.get("set-cookie")!;
    expect(sc).toMatch(/HttpOnly/); expect(sc).toMatch(/SameSite=Strict/); expect(sc).toMatch(/Path=\//);
    expect((await r.json()).next).toBe("mfa");
    const u = await usersGet(req("/api/admin/users", { cookie: cookieFrom(r) }));
    expect(u.status).toBe(401); // password alone is NOT enough
  });
  it("sets the Secure flag + __Host- prefix when COOKIE_SECURE=true", async () => {
    process.env.COOKIE_SECURE = "true";
    try {
      const r = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
      const sc = r.headers.get("set-cookie")!;
      expect(sc).toMatch(/^__Host-irb_session=/); expect(sc).toMatch(/; Secure/);
    } finally { process.env.COOKIE_SECURE = "false"; }
  });
  it("locks the account after 5 failures and rejects even the correct password while locked", async () => {
    for (let i = 0; i < 5; i++) await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: "bad-password-" + i + "xx" } }));
    const r = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
    expect(r.status).toBe(401);
    expect((getDb().prepare("SELECT locked_until FROM users WHERE email=?").get(admin.email) as { locked_until: number }).locked_until).toBeGreaterThan(Date.now() / 1000);
  });
  it("rate-limits login attempts per IP", async () => {
    let last = 0;
    for (let i = 0; i < 17; i++) last = (await loginPost(req("/api/admin/auth/login", { body: { email: `u${i}@example.test`, password: "whatever-password" } }))).status;
    expect(last).toBe(429);
  });
  it("rejects cross-origin login attempts", async () => {
    const r = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD }, origin: "https://evil.example" }));
    expect(r.status).toBe(403);
  });
  it("completes MFA, rotates the session id, and blocks TOTP replay", async () => {
    const l = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
    const pre = cookieFrom(l); const csrf = (await l.json()).csrf;
    const code = totpAt(admin.secret, Math.floor(Date.now() / 30000));
    getDb().prepare("UPDATE users SET totp_last_step=0").run();
    const m = await mfaPost(req("/api/admin/auth/mfa/verify", { body: { code }, cookie: pre, csrf }));
    expect(m.status).toBe(200);
    expect(cookieFrom(m)).not.toBe(pre); // session fixation defence
    expect((await meGet(req("/api/admin/auth/me", { cookie: pre }))).status).toBe(401); // old id dead
    const me = await meGet(req("/api/admin/auth/me", { cookie: cookieFrom(m) }));
    expect((await me.json()).stage).toBe("full");
    // replay the same code in a new login
    const l2 = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
    const m2 = await mfaPost(req("/api/admin/auth/mfa/verify", { body: { code }, cookie: cookieFrom(l2), csrf: (await l2.json()).csrf }));
    expect(m2.status).toBe(401);
  });
  it("kills a pre-MFA session after 5 wrong codes", async () => {
    const l = await loginPost(req("/api/admin/auth/login", { body: { email: admin.email, password: PASSWORD } }));
    const c = cookieFrom(l), csrf = (await l.json()).csrf;
    for (let i = 0; i < 6; i++) await mfaPost(req("/api/admin/auth/mfa/verify", { body: { code: "000000" }, cookie: c, csrf }));
    expect((await meGet(req("/api/admin/auth/me", { cookie: c }))).status).toBe(401);
  });
  it("forces MFA enrolment for users without MFA (privileged accounts cannot skip it)", async () => {
    const u = await makeUser("new-admin@example.test", "admin", false);
    const l = await loginPost(req("/api/admin/auth/login", { body: { email: u.email, password: PASSWORD } }));
    expect((await l.json()).next).toBe("enroll");
    const c = cookieFrom(l);
    expect((await usersGet(req("/api/admin/users", { cookie: c }))).status).toBe(401);
    const e = await enrollGet(req("/api/admin/auth/mfa/enroll", { cookie: c }));
    const { secret } = await e.json();
    const csrf = (await (await meGet(req("/api/admin/auth/me", { cookie: c }))).json()).csrf;
    const bad = await enrollPost(req("/api/admin/auth/mfa/enroll", { body: { code: "123456" }, cookie: c, csrf }));
    expect(bad.status).toBe(401);
    const ok = await enrollPost(req("/api/admin/auth/mfa/enroll", { body: { code: totpAt(secret, Math.floor(Date.now() / 30000)) }, cookie: c, csrf }));
    expect(ok.status).toBe(200);
  });
  it("logout invalidates the session server-side", async () => {
    const s = await login(admin.email, admin.secret);
    expect((await logoutPost(req("/api/admin/auth/logout", { body: {}, cookie: s.cookie, csrf: s.csrf }))).status).toBe(200);
    expect((await meGet(req("/api/admin/auth/me", { cookie: s.cookie }))).status).toBe(401);
  });
  it("expires idle sessions", async () => {
    const s = await login(admin.email, admin.secret);
    getDb().prepare("UPDATE sessions SET last_seen = last_seen - 4000").run();
    expect((await meGet(req("/api/admin/auth/me", { cookie: s.cookie }))).status).toBe(401);
  });
  it("password change enforces policy and revokes other sessions", async () => {
    const s1 = await login(admin.email, admin.secret);
    const s2 = await login(admin.email, admin.secret);
    const weak = await pwPost(req("/api/admin/auth/password", { body: { current: PASSWORD, next: "aaaaaaaaaaaaaa" }, cookie: s1.cookie, csrf: s1.csrf }));
    expect(weak.status).toBe(422);
    const ok = await pwPost(req("/api/admin/auth/password", { body: { current: PASSWORD, next: "a-brand-new-passphrase-99" }, cookie: s1.cookie, csrf: s1.csrf }));
    expect(ok.status).toBe(200);
    expect((await meGet(req("/api/admin/auth/me", { cookie: s2.cookie }))).status).toBe(401);
    expect((await meGet(req("/api/admin/auth/me", { cookie: s1.cookie }))).status).toBe(200);
    // restore for later tests
    const { hashPassword } = await import("@/lib/passwords");
    getDb().prepare("UPDATE users SET password_hash=? WHERE email=?").run(await hashPassword(PASSWORD), admin.email);
  });
});

describe("primitives", () => {
  it("TOTP matches RFC 6238 test vector", () => {
    // RFC 6238 SHA1 secret "12345678901234567890" at T=59 => 94287082 (8 digits) => last 6 = 287082
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(totpAt(secret, Math.floor(59 / 30))).toBe("287082");
  });
  it("verifyTotp rejects malformed codes", () => {
    const s = generateTotpSecret();
    expect(verifyTotp(s, "abcdef")).toBeNull(); expect(verifyTotp(s, "12345")).toBeNull();
  });
  it("password policy rejects short/common/derived passwords", () => {
    expect(passwordProblems("short")).not.toEqual([]);
    expect(passwordProblems("administrator")).not.toEqual([]);
    expect(passwordProblems("sarah.connor-rules", "sarah.connor@x.com")).not.toEqual([]);
    expect(passwordProblems("correct-horse-battery-staple-7")).toEqual([]);
  });
});
