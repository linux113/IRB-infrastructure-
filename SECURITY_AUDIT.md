# Security Audit — IRB Infrastructure website (defensive, local only)

**Date:** 2026-12-12 · **Scope:** this repository, built and run locally (`next start` on `localhost:3000`, throw-away SQLite DB in `/tmp`).
**Not in scope / not tested:** the real `irb.co.in` or any third-party system (no authorisation; never touched). No load/DoS testing and no destructive DB operations were performed.
**Baselines used:** OWASP Top 10:2025 and OWASP ASVS 5.0.0 as *checklists*. This document does **not** claim ASVS certification, full compliance, or that the site is "100% secure" — it records what was reviewed, what was actually tested, and what was not.

Status labels: **confirmed** (reproduced / demonstrated by a test or tool) · **potential** (plausible weakness, not exploited or no clean fix yet) · **not tested** · **not applicable**.

## 1. Architecture & trust boundaries
Next.js 16 (App Router) + React 19 + TypeScript. Node route handlers are the only backend. Data: SQLite (`better-sqlite3`, prepared statements only). Uploaded investor PDFs live in `UPLOAD_DIR` **outside** `public/` and are served only through authorising route handlers. Reverse proxy / TLS terminates in front (see `DEPLOYMENT_GUIDE.md`).

Trust boundaries: Internet → (TLS proxy) → `src/proxy.ts` (CSP nonce, HSTS, coarse admin gate) → route handlers (authoritative authN/authZ/CSRF/validation) → SQLite / upload dir.

## 2. Attack-surface inventory
| Surface | Method(s) | Auth | Controls |
|---|---|---|---|
| `/` and public pages (home, about, projects, projects/[slug], map, investors, sustainability, media, media/[slug], careers, contact, legal/[slug]) | GET | none | nonce CSP, no `dangerouslySetInnerHTML` (enforced by a test), slug allow-list, `force-dynamic` |
| `/api/contact` | POST | none | origin/Sec-Fetch-Site check, zod strict schema, 5 req/h/IP, honeypot, dedupe, size cap, CRLF rejection, IP stored only as HMAC |
| `/api/search` | GET | none | 60 req/min/IP, LIKE-wildcard escaping, bounded length |
| `/api/documents/[id]/download` | GET | none | only `published=1` rows, numeric id, key regex (no traversal), `attachment` + `nosniff`, 60 req/min/IP |
| `/api/health` | GET | none | returns `{status}` only |
| `/admin`, `/admin/login` | GET | session (edge redirect) | `noindex`, `no-store` |
| `/api/admin/auth/login` | POST | none | origin check, 15/15 min/IP + 20/15 min/account, lockout after 5 failures, generic errors, Argon2id, dummy verify for unknown users |
| `/api/admin/auth/mfa/{enroll,verify}` | GET, POST | pre-MFA session | TOTP (RFC 6238) or single-use recovery code, replay protection, 5 bad codes kill the session, 20/15 min/IP |
| `/api/admin/auth/{me,logout,password}` | GET, POST | session | CSRF token + origin on writes, password policy, other sessions revoked |
| `/api/admin/auth/recovery` | GET, POST | full session | CSRF, password re-entry, 5/15 min/IP, regeneration invalidates old codes |
| `/api/admin/{news,projects,jobs}` (+`[id]`) | GET, POST, PATCH, DELETE | full session; admin for publish/verify/delete | guard order: session → MFA stage → CSRF → role; strict zod schemas; editors save drafts only |
| `/api/admin/documents` (+`[id]`, `[id]/download`) | GET, POST, PATCH, DELETE | admin only | PDF magic-byte + `%%EOF` + deep active-content scan (object streams inflated, encrypted/uninspectable refused), 8 MB, random 48-hex key, SHA-256 stored, never auto-published |
| `/api/admin/enquiries` (+`[id]`) | GET, PATCH, DELETE | full session (delete = admin) | output encoded by React |
| `/api/admin/users` (+`[id]`), `/api/admin/audit` | GET, POST, PATCH | admin only | last-admin protection, disabling revokes sessions |
| File system | — | — | uploads `0600`, dir `0700`, keys generated server-side only |
| CLI | `admin:create`, `admin:reset-mfa`, `db:seed` | host access | no default credentials; one-time generated password |
| Third parties | none at runtime (fonts self-hosted via `@fontsource`, no analytics, no external scripts) | — | CSP `connect-src 'self'` |

## 3. Method
1. Threat-model driven design (above).
2. 73 automated security regression tests (`tests/security/*`, Vitest) calling the real route handlers.
3. SAST: Semgrep 426 rules from the public `semgrep/semgrep-rules` repo (commit `8eb1ac1`: `javascript`, `typescript`, `generic/secrets`) over `src`, `scripts`, `next.config.ts` (108 files; final run: 0 ERROR, 0 WARNING, 197 INFO).
4. Dependency audit: `npm audit` (0 advisories on 2026-12-12).
5. Secret scan: `scripts/scan-secrets.mjs` (regex rules; 0 findings over 124 files).
6. Runtime smoke: `scripts/security-smoke.mjs` (27 checks; refuses non-local targets and `irb.co.in`).
7. Real-browser end-to-end of admin login + forced MFA enrolment (headless Chromium).
8. Manual code review of auth, CRUD guard, uploads, proxy.

## 4. Findings
Full per-finding detail (evidence, impact, fix, retest) is in `VULNERABILITY_REPORT.md`; fix log in `REMEDIATION_REPORT.md`.

| ID | Component | Severity | Status | Fixed | Retest |
|---|---|---|---|---|---|
| SA-001 | `src/lib/crypto.ts` AES-GCM tag length unpinned | Low | confirmed (SAST) | yes | pass (Semgrep + unit test) |
| SA-002 | `checkOrigin` rejected same-origin browser requests lacking `Origin` | Low (availability of admin login; fail-closed) | confirmed (browser E2E) | yes | pass (E2E + 1 test) |
| SA-003 | PDF active-content filter bypassable (compressed object streams, `#xx` names) | Medium–Low | confirmed (bypass reproduced) | yes | pass (old code accepted, new code rejects; 5 tests) — no AV engine bundled |
| SA-004 | Rate limiter was in-process memory | Low / Medium multi-instance | confirmed (review) | yes (SQLite-backed, shared by all processes on the host) | pass (2 tests incl. restart persistence + existing 429 tests) — multi-node still needs Redis/edge |
| SA-005 | CSP `style-src 'unsafe-inline'` | Low | confirmed (policy) | partially (style elements nonce-only; style attributes still allowed) | pass (header test + 0 CSP violations in browser) |
| SA-006 | TOTP only; no recovery path | Low | confirmed (design gap) | yes (recovery codes); WebAuthn not added | pass (5 tests + browser E2E) |
| SA-007 | Dev-time defects caught by the regression suite (honeypot response, `safeDisplayName` edge case) | Low | confirmed | yes (before first commit) | pass |
| SA-008 | TLS / HSTS / `__Host-` Secure cookie behaviour on a real HTTPS deployment | — | not tested (local run is plain HTTP; cookie flags unit-tested with `COOKIE_SECURE=true`) | — | — |
| SA-009 | Load / DoS resilience | — | not tested (excluded by rules of engagement) | — | — |
| SA-010 | Trivy, Gitleaks, ZAP | — | not tested locally (not installable under network limits); Gitleaks is wired into CI, which has **not yet run** | — | — |
| SA-011 | The real irb.co.in | — | not tested — unauthorised | — | — |
| SA-012 | SSRF, XXE, unsafe deserialisation, SQL via ORM | — | not applicable (no server-side URL fetching from user input, no XML, no serialisation of untrusted objects, no ORM) | — | — |

Severity scale: Critical / High / Medium / Low / Info. **No Critical or High findings were identified** (all confirmed findings above now have a fix and a retest; residual risks are stated in each row); absence of findings is not proof of absence of vulnerabilities.

## 5. OWASP Top 10:2025 mapping
| Category | Evidence / status |
|---|---|
| A01 Broken Access Control | 17 authz tests: anonymous 401, forged cookies, editor vs admin, publish gate, last-admin, IDOR on documents, traversal ids — **tested, pass** |
| A02 Security Misconfiguration | CSP (nonce, no `unsafe-eval`/script `unsafe-inline`), nosniff, X-Frame-Options, Referrer/Permissions-Policy, COOP/CORP, no `X-Powered-By`, no source maps — **tested locally; HTTPS-only items not tested** |
| A03 Software Supply Chain Failures | lockfile committed, `npm audit` 0 advisories, CI `npm audit` + dependency-review, no runtime third-party scripts — **partly tested** (CI not yet executed) |
| A04 Cryptographic Failures | Argon2id (m=64 MiB, t=3), AES-256-GCM for TOTP secrets (SA-001 fixed), HMAC-hashed IPs, session ids stored hashed — **tested** |
| A05 Injection | prepared statements, SQLi payload tests, LIKE escaping, strict zod, CRLF rejection, no raw HTML sinks (static test + Semgrep) — **tested** |
| A06 Insecure Design | editors cannot publish, unverified content flagged `sample`/`verified=0`, no fabricated vacancies (test), documents never auto-published — **tested** |
| A07 Authentication Failures | lockout, rate limits, mandatory MFA, TOTP replay block, session rotation, idle/absolute expiry — **tested** (SA-006 residual: no WebAuthn) |
| A08 Software or Data Integrity Failures | upload deep PDF inspection + SHA-256, CSRF token + origin, CI gates — **tested** (SA-003 residual: no AV) |
| A09 Security Logging & Alerting Failures | `audit_log` for auth/CRUD/denials, redacted structured logs, optional alert webhook — **tested** (no SIEM integration) |
| A10 Mishandling of Exceptional Conditions | `safe()` wrapper returns generic errors, no stack traces (tested, smoke I-01), fail-closed origin check — **tested** |

## 6. ASVS 5.0.0 — chapter-level self-assessment (not a certification)
Reviewed against: encoding/sanitisation, validation & business logic, file handling, authentication, session management, authorisation, self-contained tokens (N/A — opaque sessions), API & web service, configuration, secure communication, cryptography, logging & error handling, data protection, OAuth/OIDC (N/A — not used), WebRTC (N/A). Controls above map to L1 and most L2 requirements in these chapters; residual gaps are listed in the findings table (no AV engine, no WebAuthn, inline style attributes, multi-node rate limiting) and in the "not tested" items. Run a formal ASVS L2 review before go-live.

## 7. Content-integrity risks (non-technical)
Statistics from the storyboard (28+ assets, ₹940B+, 13 states, 1.5M+ vehicles, 21 yrs) and all seeded projects/news/documents are **unverified placeholders**, labelled on-page ("Indicative company figures", "Sample"). Leadership, milestones and vacancies are intentionally not invented. Replace with company-approved data via the admin CMS before launch.
