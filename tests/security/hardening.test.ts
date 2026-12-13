import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { deflateSync } from "node:zlib";
import { cookieFrom, getDb, makeUser, req, reset, PASSWORD } from "../helpers";
import { POST as loginPost } from "@/app/api/admin/auth/login/route";
import { GET as enrollGet, POST as enrollPost } from "@/app/api/admin/auth/mfa/enroll/route";
import { POST as verifyPost } from "@/app/api/admin/auth/mfa/verify/route";
import { GET as recGet, POST as recPost } from "@/app/api/admin/auth/recovery/route";
import { totpAt } from "@/lib/totp";
import { rateLimit } from "@/lib/rate-limit";
import { inspectPdf, sniffPdf } from "@/lib/uploads";
import { samplePdf } from "@/lib/seed-content";

beforeEach(() => reset());

// ---------- SA-006: recovery codes ----------
async function firstLogin(email: string) {
  const l = await loginPost(req("/api/admin/auth/login", { body: { email, password: PASSWORD } }));
  const lj = await l.json(); return { cookie: cookieFrom(l), csrf: lj.csrf as string, next: lj.next as string };
}
async function fullSession(email: string, secret: string) {
  const l = await firstLogin(email);
  getDb().prepare("UPDATE users SET totp_last_step = 0 WHERE email = ?").run(email);
  const m = await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: totpAt(secret, Math.floor(Date.now() / 30000)) }, cookie: l.cookie, csrf: l.csrf }));
  expect(m.status).toBe(200); return { cookie: cookieFrom(m), csrf: (await m.json()).csrf as string };
}

describe("MFA recovery codes (SA-006)", () => {
  const email = "recov@example.test"; let secret = "", codes: string[] = [];
  beforeAll(async () => {
    await makeUser(email, "admin", false);
    const l = await firstLogin(email);
    expect(l.next).toBe("enroll");
    const g = await enrollGet(req("/api/admin/auth/mfa/enroll", { cookie: l.cookie }));
    secret = (await g.json()).secret;
    const e = await enrollPost(req("/api/admin/auth/mfa/enroll", { body: { code: totpAt(secret, Math.floor(Date.now() / 30000)) }, cookie: l.cookie, csrf: l.csrf }));
    expect(e.status).toBe(200);
    codes = (await e.json()).recoveryCodes;
  });

  it("enrolment issues 10 well-formed codes once, stored only as keyed hashes", () => {
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) expect(c).toMatch(/^[a-hj-km-np-z2-9]{5}-[a-hj-km-np-z2-9]{5}$/);
    const rows = getDb().prepare("SELECT code_hash FROM recovery_codes").all() as { code_hash: string }[];
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const c of codes) expect(rows.some((r) => r.code_hash.includes(c.replace("-", "")) || r.code_hash === c)).toBe(false);
  });

  it("a recovery code completes login exactly once", async () => {
    const a = await firstLogin(email);
    const ok = await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: codes[0].toUpperCase() }, cookie: a.cookie, csrf: a.csrf }));
    expect(ok.status).toBe(200);
    const b = await firstLogin(email);
    const replay = await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: codes[0] }, cookie: b.cookie, csrf: b.csrf }));
    expect(replay.status).toBe(401);
    expect(getDb().prepare("SELECT 1 FROM audit_log WHERE action='auth.recovery_code_used'").get()).toBeTruthy();
  });

  it("wrong recovery codes are rejected and the pre-MFA session is killed after 5 bad tries", async () => {
    const a = await firstLogin(email);
    for (let i = 0; i < 5; i++) expect((await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: "aaaaa-bbbbb" }, cookie: a.cookie, csrf: a.csrf }))).status).toBe(401);
    // 6th attempt even with a valid code: session is gone
    expect((await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: codes[1] }, cookie: a.cookie, csrf: a.csrf }))).status).toBe(401);
  });

  it("malformed codes fail validation", async () => {
    const a = await firstLogin(email);
    for (const code of ["12345", "abcde-fghi", "' OR 1=1--", "aaaaa_bbbbb"]) expect((await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code }, cookie: a.cookie, csrf: a.csrf }))).status).toBe(422);
  });

  it("regeneration needs the password + CSRF, and invalidates the old set", async () => {
    const s = await fullSession(email, secret);
    expect((await recPost(req("/api/admin/auth/recovery", { body: { password: "wrong-password-123" }, cookie: s.cookie, csrf: s.csrf }))).status).toBe(403);
    expect((await recPost(req("/api/admin/auth/recovery", { body: { password: PASSWORD }, cookie: s.cookie }))).status).toBe(403); // no CSRF token
    expect((await recPost(req("/api/admin/auth/recovery", { body: { password: PASSWORD } }))).status).toBe(401); // anonymous
    const r = await recPost(req("/api/admin/auth/recovery", { body: { password: PASSWORD }, cookie: s.cookie, csrf: s.csrf }));
    expect(r.status).toBe(200);
    const fresh: string[] = (await r.json()).recoveryCodes;
    expect(fresh).toHaveLength(10);
    const c = await recGet(req("/api/admin/auth/recovery", { cookie: s.cookie })); expect((await c.json()).remaining).toBe(10);
    const a = await firstLogin(email);
    expect((await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: codes[2] }, cookie: a.cookie, csrf: a.csrf }))).status).toBe(401); // old code dead
    const b = await firstLogin(email);
    expect((await verifyPost(req("/api/admin/auth/mfa/verify", { body: { code: fresh[0] }, cookie: b.cookie, csrf: b.csrf }))).status).toBe(200);
  });
});

// ---------- SA-004: persistent rate limiter ----------
describe("persistent rate limiter (SA-004)", () => {
  it("enforces the window and counts are stored in the database", () => {
    const t = 1_900_000_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("t:a", 3, 60_000, t + i).ok).toBe(true);
    const blocked = rateLimit("t:a", 3, 60_000, t + 10);
    expect(blocked.ok).toBe(false); expect(blocked.retryAfter).toBeGreaterThan(0);
    expect((getDb().prepare("SELECT COUNT(*) n FROM rate_hits WHERE key='t:a'").get() as { n: number }).n).toBe(3);
    expect(rateLimit("t:b", 3, 60_000, t).ok).toBe(true); // independent keys
    expect(rateLimit("t:a", 3, 60_000, t + 61_000).ok).toBe(true); // window slides
  });
  it("survives a process restart (new connection to the same file)", () => {
    const t = Date.now();
    for (let i = 0; i < 2; i++) rateLimit("t:restart", 2, 60_000, t);
    const g = globalThis as { __irbDb?: { close(): void } };
    g.__irbDb?.close(); g.__irbDb = undefined; // simulates a fresh process: module state is gone, the file remains
    expect(rateLimit("t:restart", 2, 60_000, t + 1).ok).toBe(false);
  });
});

// ---------- SA-003: deep PDF inspection ----------
function pdfWithObjStm(inner: string, dictExtra = "/Filter /FlateDecode", compress = true): Buffer {
  const body = compress ? deflateSync(Buffer.from(inner, "latin1")) : Buffer.from(inner, "latin1");
  return Buffer.concat([
    Buffer.from(`%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /N 1 /First 4 ${dictExtra} /Length ${body.length} >>\nstream\n`, "latin1"),
    body, Buffer.from("\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\nstartxref\n0\n%%EOF\n", "latin1"),
  ]);
}
const plain = (extra: string) => Buffer.from(String(samplePdf("t")).replace("%%EOF", `${extra}\n%%EOF`), "latin1");

describe("PDF inspection (SA-003)", () => {
  it("accepts a clean document and a clean compressed object stream", () => {
    expect(sniffPdf(samplePdf("Annual Report"))).toBe(true);
    expect(inspectPdf(pdfWithObjStm("5 0 << /Type /Annot /Subtype /Link >>")).ok).toBe(true);
  });
  it("rejects plain active content, including hex-escaped names", () => {
    expect(sniffPdf(plain("<< /S /JavaScript /JS (app.alert(1)) >>"))).toBe(false);
    expect(sniffPdf(plain("<< /S /J#61vaScr#69pt >>"))).toBe(false);
    expect(sniffPdf(plain("<< /OpenAction 5 0 R >>"))).toBe(false);
    expect(sniffPdf(plain("<< /Type /Filespec /EF << /F 7 0 R >> /Type /EmbeddedFile >>"))).toBe(false);
  });
  it("finds active content hidden inside a compressed object stream", () => {
    expect(inspectPdf(pdfWithObjStm("5 0 << /S /JavaScript /JS (app.alert(1)) >>")).ok).toBe(false);
    expect(inspectPdf(pdfWithObjStm("5 0 << /S /J#61vaScript >>")).ok).toBe(false);
  });
  it("fails closed on uninspectable filters, encryption, corrupt streams and decompression bombs", () => {
    expect(inspectPdf(pdfWithObjStm("5 0 << /S /JavaScript >>", "/Filter [/ASCIIHexDecode /FlateDecode]", false)).ok).toBe(false);
    expect(inspectPdf(plain("<< /Encrypt 9 0 R >>")).ok).toBe(false);
    expect(inspectPdf(pdfWithObjStm("not zlib data", "/Filter /FlateDecode", false)).ok).toBe(false);
    const bomb = pdfWithObjStm("", "/Filter /FlateDecode", false);
    const zeros = deflateSync(Buffer.alloc(40 * 1024 * 1024));
    const bombPdf = Buffer.concat([Buffer.from(`%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /Filter /FlateDecode /Length ${zeros.length} >>\nstream\n`, "latin1"), zeros, Buffer.from("\nendstream\nendobj\n%%EOF\n", "latin1")]);
    expect(bomb.length).toBeGreaterThan(0);
    expect(inspectPdf(bombPdf).ok).toBe(false);
  });
  it("rejects non-PDF and truncated input", () => {
    expect(sniffPdf(Buffer.from("MZ\x90\x00 not a pdf at all"))).toBe(false);
    expect(sniffPdf(Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n"))).toBe(false);
  });
});
