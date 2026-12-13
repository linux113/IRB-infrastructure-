// Non-destructive HTTP smoke checks for a LOCAL / staging instance that YOU own.
// Usage: BASE_URL=http://localhost:3000 npm run scan:smoke
// Refuses to run against public hosts unless ALLOW_REMOTE=1 is set explicitly (only for systems you are authorised to test).
const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const host = new URL(base).hostname;
const isLocal = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(host);
if (/(^|\.)irb\.co\.in$/i.test(host)) { console.error("Refusing: the real irb.co.in must never be scanned."); process.exit(2); }
if (!isLocal && process.env.ALLOW_REMOTE !== "1") { console.error(`Refusing non-local target ${host}. Set ALLOW_REMOTE=1 only for systems you are authorised to test.`); process.exit(2); }
const prod = process.env.EXPECT_HTTPS === "1" || base.startsWith("https://");

const results = [];
const check = (id, name, ok, detail = "") => { results.push({ id, name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${id}  ${name}${ok ? "" : "  -> " + detail}`); };
const get = (p, o = {}) => fetch(base + p, { redirect: "manual", ...o });

const home = await get("/");
const h = (n) => home.headers.get(n) || "";
const csp = h("content-security-policy");
check("H-01", "CSP present with default-src/object-src/frame-ancestors", /default-src/.test(csp) && /object-src 'none'/.test(csp) && /frame-ancestors 'none'/.test(csp), csp.slice(0, 120));
check("H-02", "CSP script-src has nonce and no unsafe-inline/unsafe-eval", /script-src[^;]*'nonce-/.test(csp) && !/script-src[^;]*'unsafe-(inline|eval)'/.test(csp), csp);
const home2 = await get("/");
check("H-03", "CSP nonce differs per request", csp !== (home2.headers.get("content-security-policy") || ""));
check("H-04", "X-Content-Type-Options: nosniff", h("x-content-type-options") === "nosniff");
check("H-05", "Clickjacking protection (X-Frame-Options or frame-ancestors)", /DENY|SAMEORIGIN/i.test(h("x-frame-options")) || /frame-ancestors/.test(csp));
check("H-06", "Referrer-Policy set", !!h("referrer-policy"));
check("H-07", "Permissions-Policy set", !!h("permissions-policy"));
check("H-08", "X-Powered-By not disclosed", !h("x-powered-by"));
if (prod) check("H-09", "HSTS set over HTTPS", /max-age=\d{7,}/.test(h("strict-transport-security")));
else console.log("SKIP  H-09  HSTS (target is plain http)");

const adm = await get("/api/admin/news");
check("A-01", "Admin API rejects anonymous requests (401/403)", [401, 403].includes(adm.status), String(adm.status));
const admPage = await get("/admin");
check("A-02", "Admin UI redirects anonymous users to login", [302, 303, 307, 308].includes(admPage.status) && /\/admin\/login/.test(admPage.headers.get("location") || ""), String(admPage.status));
check("A-03", "Admin API responses are not cacheable", /no-store/.test(adm.headers.get("cache-control") || ""));
const bad = await get("/api/admin/auth/login", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json" }, body: JSON.stringify({ email: "x@example.com", password: "x" }) });
check("C-01", "Cross-origin login POST rejected (CSRF)", bad.status === 403, String(bad.status));
const nomfa = await get("/api/admin/auth/login", { method: "POST", headers: { origin: base, "content-type": "application/json" }, body: "{not json" });
const nb = await nomfa.text();
check("I-01", "Malformed JSON → 4xx without stack trace", nomfa.status >= 400 && nomfa.status < 500 && !/\bat .*\(.*:\d+:\d+\)|node_modules/.test(nb), `${nomfa.status} ${nb.slice(0, 80)}`);

for (const p of ["/.env", "/.git/config", "/storage/uploads/", "/data/irb.db", "/package.json", "/_next/../.env", "/api/documents/..%2f..%2f.env/download"]) {
  const r = await get(p); const b = await r.text();
  check("E-01", `Sensitive path not exposed: ${p}`, r.status !== 200 || !/(APP_ENCRYPTION_KEY|\[core\]|"dependencies"|SQLite format)/.test(b), String(r.status));
}
const dl = await get("/api/documents/999999/download");
check("E-02", "Unknown/unpublished document id → 404", dl.status === 404, String(dl.status));
const nf = await get("/definitely-not-a-page-" + Date.now());
check("E-03", "404 page does not leak internals", nf.status === 404 && !/node_modules|webpack|stack/i.test(await nf.text()));
const ctSrc = await get("/_next/static/chunks/main.js.map");
check("E-04", "No public source maps", ctSrc.status === 404);
const opt = await get("/api/contact", { method: "OPTIONS", headers: { origin: "https://evil.example", "access-control-request-method": "POST" } });
check("X-01", "No permissive CORS (no ACAO: * / reflected origin)", !["*", "https://evil.example"].includes(opt.headers.get("access-control-allow-origin") || ""));
const redir = await get("/admin/login?next=https://evil.example");
check("R-01", "Login page does not redirect to external next=", ![301, 302, 303, 307, 308].includes(redir.status) || !/evil\.example/.test(redir.headers.get("location") || ""));
const robots = await (await get("/robots.txt")).text();
check("S-01", "robots.txt disallows /admin and /api", /Disallow:\s*\/admin/.test(robots) && /Disallow:\s*\/api/.test(robots));
const health = await get("/api/health");
check("S-02", "Health endpoint exposes only status", health.status === 200 && Object.keys(await health.json()).join() === "status");

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
