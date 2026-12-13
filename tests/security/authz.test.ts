import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ctxId, getDb, login, makeUser, req, reset } from "../helpers";
import { GET as usersGet, POST as usersPost } from "@/app/api/admin/users/route";
import { PATCH as userPatch } from "@/app/api/admin/users/[id]/route";
import { GET as auditGet } from "@/app/api/admin/audit/route";
import { GET as docsGet } from "@/app/api/admin/documents/route";
import { GET as enqGet } from "@/app/api/admin/enquiries/route";
import { DELETE as enqDelete } from "@/app/api/admin/enquiries/[id]/route";
import { GET as newsGet, POST as newsPost } from "@/app/api/admin/news/route";
import { PATCH as newsPatch, DELETE as newsDelete } from "@/app/api/admin/news/[id]/route";
import { POST as projPost } from "@/app/api/admin/projects/route";
import { PATCH as projPatch } from "@/app/api/admin/projects/[id]/route";
import { GET as adminDocDl } from "@/app/api/admin/documents/[id]/download/route";
import { GET as publicDocDl } from "@/app/api/documents/[id]/download/route";
import { PASSWORD } from "../helpers";

type S = { cookie: string; csrf: string };
let admin: S, editor: S, editorUser: { id: number };
const news = (over = {}) => ({ slug: "test-" + Math.random().toString(36).slice(2, 8), title: "Test headline here", category: "News", summary: "A summary that is long enough.", body: "", published_at: 1700000000, published: false, ...over });

beforeAll(async () => {
  const a = await makeUser("admin2@example.test", "admin");
  const e = await makeUser("editor@example.test", "editor");
  editorUser = e;
  admin = await login(a.email, a.secret);
  editor = await login(e.email, e.secret);
});
beforeEach(() => reset());
const as = (s: S, o = {}) => ({ cookie: s.cookie, csrf: s.csrf, ...o });

describe("broken access control", () => {
  it.each([
    ["users", () => usersGet(req("/api/admin/users"))],
    ["audit", () => auditGet(req("/api/admin/audit"))],
    ["documents", () => docsGet(req("/api/admin/documents"))],
    ["enquiries", () => enqGet(req("/api/admin/enquiries"))],
    ["news", () => newsGet(req("/api/admin/news"))],
  ])("anonymous users cannot reach /api/admin/%s", async (_n, fn) => {
    expect((await fn()).status).toBe(401);
  });
  it("forged / random session cookies are rejected", async () => {
    for (const c of ["irb_session=" + "A".repeat(43), "irb_session=' OR 1=1--", "irb_session="]) expect((await usersGet(req("/api/admin/users", { cookie: c }))).status).toBe(401);
  });
  it("editors are blocked from admin-only functionality (vertical privilege escalation)", async () => {
    expect((await usersGet(req("/api/admin/users", as(editor)))).status).toBe(403);
    expect((await auditGet(req("/api/admin/audit", as(editor)))).status).toBe(403);
    expect((await docsGet(req("/api/admin/documents", as(editor)))).status).toBe(403);
    expect((await usersPost(req("/api/admin/users", as(editor, { body: { email: "x@example.test", role: "admin", password: PASSWORD + "zz" } })))).status).toBe(403);
    expect((await userPatch(req(`/api/admin/users/${editorUser.id}`, as(editor, { method: "PATCH", body: { role: "admin" } })), ctxId(editorUser.id))).status).toBe(403);
    expect((await enqDelete(req("/api/admin/enquiries/1", as(editor, { method: "DELETE" })), ctxId(1))).status).toBe(403);
  });
  it("editors cannot publish content or edit live content (unauthorized publishing)", async () => {
    const pub = await newsPost(req("/api/admin/news", as(editor, { body: news({ published: true }) })));
    expect(pub.status).toBe(403);
    const draft = await newsPost(req("/api/admin/news", as(editor, { body: news() })));
    expect(draft.status).toBe(201);
    const id = (await draft.json()).id;
    expect((await newsPatch(req(`/api/admin/news/${id}`, as(editor, { method: "PATCH", body: { published: true } })), ctxId(id))).status).toBe(403);
    // admin publishes; editor can then no longer modify it
    expect((await newsPatch(req(`/api/admin/news/${id}`, as(admin, { method: "PATCH", body: { published: true } })), ctxId(id))).status).toBe(200);
    expect((await newsPatch(req(`/api/admin/news/${id}`, as(editor, { method: "PATCH", body: { title: "Defaced headline!!" } })), ctxId(id))).status).toBe(403);
    expect((await newsDelete(req(`/api/admin/news/${id}`, as(editor, { method: "DELETE" })), ctxId(id))).status).toBe(403);
    // editors also cannot self-verify projects
    const pr = await projPost(req("/api/admin/projects", as(editor, { body: { slug: "p-test-x", name: "Project X", state: "Goa", mode: "BOT", status: "Upcoming", summary: "Summary long enough.", lat: 15.3, lng: 74, verified: true } })));
    expect(pr.status).toBe(403);
    void projPatch;
  });
  it("last administrator cannot be demoted/disabled; users cannot alter themselves", async () => {
    const adminRow = getDb().prepare("SELECT id FROM users WHERE email='admin2@example.test'").get() as { id: number };
    const r = await userPatch(req(`/api/admin/users/${adminRow.id}`, as(admin, { method: "PATCH", body: { disabled: true } })), ctxId(adminRow.id));
    expect(r.status).toBe(409);
  });
  it("disabling a user immediately revokes their sessions", async () => {
    const t = await makeUser("temp-ed@example.test", "editor");
    const s = await login(t.email, t.secret);
    expect((await newsGet(req("/api/admin/news", as(s)))).status).toBe(200);
    expect((await userPatch(req(`/api/admin/users/${t.id}`, as(admin, { method: "PATCH", body: { disabled: true } })), ctxId(t.id))).status).toBe(200);
    expect((await newsGet(req("/api/admin/news", as(s)))).status).toBe(401);
  });
});

describe("CSRF", () => {
  it("rejects state-changing admin requests without the CSRF token", async () => {
    const r = await newsPost(req("/api/admin/news", { body: news(), cookie: admin.cookie }));
    expect(r.status).toBe(403);
  });
  it("rejects a wrong CSRF token", async () => {
    expect((await newsPost(req("/api/admin/news", { body: news(), cookie: admin.cookie, csrf: "x".repeat(32) }))).status).toBe(403);
  });
  it("origin-less requests pass only with browser-set Sec-Fetch-Site: same-origin; cross-site is always refused", async () => {
    const base = { body: news(), cookie: admin.cookie, csrf: admin.csrf, origin: null as null };
    expect((await newsPost(req("/api/admin/news", { ...base, body: news(), headers: { "sec-fetch-site": "same-origin" } }))).status).toBe(201);
    expect((await newsPost(req("/api/admin/news", { ...base, body: news(), headers: { "sec-fetch-site": "cross-site" } }))).status).toBe(403);
    expect((await newsPost(req("/api/admin/news", { ...base, body: news(), headers: { "sec-fetch-site": "same-site" } }))).status).toBe(403);
  });
  it("rejects cross-origin and origin-less requests even with valid cookie+token", async () => {
    expect((await newsPost(req("/api/admin/news", { body: news(), cookie: admin.cookie, csrf: admin.csrf, origin: "https://evil.example" }))).status).toBe(403);
    expect((await newsPost(req("/api/admin/news", { body: news(), cookie: admin.cookie, csrf: admin.csrf, origin: null }))).status).toBe(403);
    expect((await newsPost(req("/api/admin/news", { body: news(), cookie: admin.cookie, csrf: admin.csrf, headers: { "sec-fetch-site": "cross-site" } }))).status).toBe(403);
  });
});

describe("document authorization (IDOR)", () => {
  it("public endpoint serves only published documents; unpublished returns 404", async () => {
    const db = getDb();
    const unpub = db.prepare("INSERT INTO documents (title,category,file_key,original_name,mime,size,sha256,published,created_at) VALUES ('Draft','Announcement',?,?,?,?,?,0,1)")
      .run("a".repeat(48) + ".pdf", "draft.pdf", "application/pdf", 10, "x");
    const id = Number(unpub.lastInsertRowid);
    expect((await publicDocDl(req(`/api/documents/${id}/download`), ctxId(id))).status).toBe(404);
    const pub = db.prepare("SELECT id FROM documents WHERE published=1 LIMIT 1").get() as { id: number };
    const ok = await publicDocDl(req(`/api/documents/${pub.id}/download`), ctxId(pub.id));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("application/pdf");
    expect(ok.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(ok.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("admin document endpoint is admin-only", async () => {
    expect((await adminDocDl(req("/api/admin/documents/1/download"), ctxId(1))).status).toBe(401);
    expect((await adminDocDl(req("/api/admin/documents/1/download", as(editor)), ctxId(1))).status).toBe(403);
  });
  it("rejects non-numeric / traversal-style ids", async () => {
    for (const id of ["../../etc/passwd", "1;DROP TABLE documents", "-1", "0", "1e3", "99999999999999"]) expect((await publicDocDl(req("/api/documents/x/download"), ctxId(id))).status).toBe(404);
  });
  it("a tampered file_key can never resolve outside the upload dir", async () => {
    const { resolveKey } = await import("@/lib/uploads");
    for (const k of ["../../etc/passwd", "..%2f..%2fetc%2fpasswd", "/etc/passwd", "a/b.pdf", "A".repeat(48) + ".pdf", "a".repeat(48) + ".html"]) expect(resolveKey(k)).toBeNull();
    expect(resolveKey("a".repeat(48) + ".pdf")).not.toBeNull();
  });
});
