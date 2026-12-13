import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb, login, makeUser, req, reset } from "../helpers";
import { POST as contactPost } from "@/app/api/contact/route";
import { GET as searchGet } from "@/app/api/search/route";
import { POST as newsPost } from "@/app/api/admin/news/route";
import { POST as upload, GET as docsGet } from "@/app/api/admin/documents/route";
import { samplePdf } from "@/lib/seed-content";
import { sniffPdf, safeDisplayName } from "@/lib/uploads";
import { redact } from "@/lib/logger";
import fs from "node:fs";
import path from "node:path";

const valid = (o = {}) => ({ type: "general", name: "Asha Rao", email: "asha@example.test", message: "Hello, I would like to know more about your projects.", ...o });
let admin: { cookie: string; csrf: string };
beforeAll(async () => { const a = await makeUser("admin3@example.test", "admin"); admin = await login(a.email, a.secret); });
beforeEach(() => reset());

describe("input validation & injection resistance", () => {
  it("accepts a valid enquiry", async () => {
    expect((await contactPost(req("/api/contact", { body: valid() }))).status).toBe(201);
  });
  it("SQL injection payloads are stored inert (parameterised queries) and tables survive", async () => {
    const payload = "Robert'); DROP TABLE enquiries;-- ' OR '1'='1";
    const r = await contactPost(req("/api/contact", { body: valid({ name: payload, email: "sqli@example.test", message: payload + " padding text" }) }));
    expect(r.status).toBe(201);
    const row = getDb().prepare("SELECT name FROM enquiries WHERE email='sqli@example.test'").get() as { name: string };
    expect(row.name).toBe(payload);
    expect(getDb().prepare("SELECT COUNT(*) c FROM enquiries").get()).toBeTruthy();
    const s = await searchGet(req("/api/search?q=" + encodeURIComponent("' OR 1=1 --")));
    expect(s.status).toBe(200); expect((await s.json()).results).toEqual([]);
    const wild = await searchGet(req("/api/search?q=%25%25"));
    expect((await wild.json()).results).toEqual([]); // LIKE wildcards are escaped, not interpreted
  });
  it("rejects unknown fields (mass assignment) and wrong types", async () => {
    expect((await contactPost(req("/api/contact", { body: valid({ status: "resolved", id: 1 }) }))).status).toBe(422);
    expect((await contactPost(req("/api/contact", { body: valid({ email: { $ne: "" } }) }))).status).toBe(422); // NoSQL-style operator object
    expect((await contactPost(req("/api/contact", { body: valid({ type: "admin" }) }))).status).toBe(422);
  });
  it("rejects header-injection style input in single-line fields", async () => {
    expect((await contactPost(req("/api/contact", { body: valid({ name: "Eve\r\nBcc: victim@example.test" }) }))).status).toBe(422);
  });
  it("enforces content-type and request size limits, and malformed JSON returns 400 with no internals", async () => {
    expect((await contactPost(req("/api/contact", { raw: "x=1", headers: { "content-type": "text/plain" } }))).status).toBe(415);
    expect((await contactPost(req("/api/contact", { body: valid({ message: "a".repeat(20000) }) }))).status).toBe(413);
    const bad = await contactPost(req("/api/contact", { raw: "{not json", headers: { "content-type": "application/json" } }));
    expect(bad.status).toBe(400);
    expect(JSON.stringify(await bad.json())).not.toMatch(/at |stack|node_modules|SQLITE/i);
  });
  it("blocks cross-origin form posts (CSRF on public form)", async () => {
    expect((await contactPost(req("/api/contact", { body: valid(), origin: "https://evil.example" }))).status).toBe(403);
  });
  it("rate-limits the contact form and de-duplicates repeated submissions", async () => {
    const same = await contactPost(req("/api/contact", { body: valid({ email: "dup@example.test" }) }));
    const again = await contactPost(req("/api/contact", { body: valid({ email: "dup@example.test" }) }));
    expect(same.status).toBe(201); expect(again.status).toBe(200);
    expect((getDb().prepare("SELECT COUNT(*) c FROM enquiries WHERE email='dup@example.test'").get() as { c: number }).c).toBe(1);
    reset();
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await contactPost(req("/api/contact", { body: valid({ email: `f${i}@example.test`, message: "Different message number " + i + " here." }) }))).status);
    expect(codes.slice(0, 5).every((c) => c === 201)).toBe(true);
    expect(codes[5]).toBe(429);
  });
  it("honeypot submissions get a success response but are not stored", async () => {
    const r = await contactPost(req("/api/contact", { body: valid({ email: "bot@example.test", website: "http://spam.example" }) }));
    expect(r.status).toBe(202);
    expect(getDb().prepare("SELECT 1 FROM enquiries WHERE email='bot@example.test'").get()).toBeUndefined();
  });
  it("XSS payloads are never executed server-side: API returns JSON, UI renders as text", async () => {
    const xss = '<img src=x onerror=alert(1)><script>alert(1)</script>';
    const r = await newsPost(req("/api/admin/news", { cookie: admin.cookie, csrf: admin.csrf, body: { slug: "xss-test-1", title: xss + " title", category: "News", summary: "summary long enough " + xss, body: xss, published_at: 1700000000, published: false } }));
    expect(r.status).toBe(201);
    expect(r.headers.get("content-type")).toMatch(/application\/json/);
    // Rendering safety: components print text through React (auto-escaped); there must be no raw-HTML sinks.
    const offenders: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p); else if (/\.(tsx?|jsx?)$/.test(f.name) && /dangerouslySetInnerHTML|\binnerHTML\b|document\.write|\beval\(/.test(fs.readFileSync(p, "utf8"))) offenders.push(p);
    });
    walk(path.resolve("src"));
    expect(offenders).toEqual([]);
  });
  it("rejects image paths outside the allowlist (path traversal / SSRF-style values)", async () => {
    const r = await newsPost(req("/api/admin/news", { cookie: admin.cookie, csrf: admin.csrf, body: { slug: "img-test-1", title: "Image test title", category: "News", summary: "summary long enough", image: "../../etc/passwd", published_at: 1700000000 } }));
    expect(r.status).toBe(422);
  });
});

function form(file: Blob | string, name: string, extra: Record<string, string> = {}) {
  const f = new FormData();
  f.set("file", typeof file === "string" ? new Blob([file]) : file, name);
  f.set("title", extra.title ?? "Uploaded test document"); f.set("category", extra.category ?? "Announcement");
  return f;
}
const up = (f: FormData) => upload(req("/api/admin/documents", { raw: f, cookie: admin.cookie, csrf: admin.csrf }));

describe("file upload security", () => {
  it("accepts a real PDF and stores it under a random name outside public/", async () => {
    const r = await up(form(new Blob([new Uint8Array(samplePdf("t"))], { type: "application/pdf" }), "../../evil name.pdf"));
    expect(r.status).toBe(201);
    const row = getDb().prepare("SELECT * FROM documents WHERE id=?").get((await r.json()).id) as { file_key: string; original_name: string; published: number };
    expect(row.file_key).toMatch(/^[a-f0-9]{48}\.pdf$/);
    expect(row.original_name).not.toMatch(/[\\/]/);
    expect(row.published).toBe(0); // uploads are never auto-published
    expect(fs.existsSync(path.join(process.env.UPLOAD_DIR!, row.file_key))).toBe(true);
    expect(path.resolve(process.env.UPLOAD_DIR!).startsWith(path.resolve("public"))).toBe(false);
  });
  it("never trusts extension or declared MIME: HTML/SVG/EXE disguised as PDF are rejected", async () => {
    for (const [content, mime] of [["<html><script>alert(1)</script></html>", "application/pdf"], ['<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', "image/svg+xml"], ["MZ\u0090\u0000\u0003", "application/pdf"], ["", "application/pdf"]] as const) {
      const r = await up(form(new Blob([content], { type: mime }), "report.pdf"));
      expect([415, 413]).toContain(r.status);
    }
  });
  it("rejects PDFs containing JavaScript / auto-launch actions", async () => {
    const evil = Buffer.from(samplePdf("x").toString("latin1").replace("/Type /Catalog", "/Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >>"), "latin1");
    expect(sniffPdf(evil)).toBe(false);
    expect((await up(form(new Blob([new Uint8Array(evil)]), "x.pdf"))).status).toBe(415);
  });
  it("enforces the size limit and category allowlist", async () => {
    const big = Buffer.concat([samplePdf("x"), Buffer.alloc(9 * 1024 * 1024)]);
    expect((await up(form(new Blob([new Uint8Array(big)]), "big.pdf"))).status).toBe(413);
    expect((await up(form(new Blob([new Uint8Array(samplePdf("x"))]), "a.pdf", { category: "Hack" }))).status).toBe(422);
  });
  it("sanitises display names", () => {
    expect(safeDisplayName("../../etc/<script>.exe")).toMatch(/^[A-Za-z0-9._ -]+\.pdf$/);
    expect(safeDisplayName("...")).toBe("document.pdf");
  });
  it("uploads require admin + CSRF", async () => {
    expect((await upload(req("/api/admin/documents", { raw: form("x", "a.pdf") }))).status).toBe(401);
    expect((await upload(req("/api/admin/documents", { raw: form("x", "a.pdf"), cookie: admin.cookie }))).status).toBe(403);
    expect((await docsGet(req("/api/admin/documents", { cookie: admin.cookie }))).status).toBe(200);
  });
});

describe("logging hygiene", () => {
  it("redacts credentials and tokens", () => {
    const out = JSON.stringify(redact({ password: "hunter2", token: "t", nested: { sessionId: "s", totpCode: "123456", ok: "fine" }, cookie: "c" }));
    expect(out).not.toMatch(/hunter2|"t"|123456/); expect(out).toContain("fine");
  });
  it("audit log never contains submitted passwords", async () => {
    const { POST: loginPost } = await import("@/app/api/admin/auth/login/route");
    await loginPost(req("/api/admin/auth/login", { body: { email: "admin3@example.test", password: "SuperSecret-Pass-Marker-123" } }));
    const rows = JSON.stringify(getDb().prepare("SELECT * FROM audit_log").all());
    expect(rows).not.toContain("SuperSecret-Pass-Marker-123");
    expect(rows).toContain("auth.login_failed");
  });
});
