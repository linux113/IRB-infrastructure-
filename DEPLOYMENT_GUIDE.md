# Deployment Guide

## 0. Release gate (blocking)
Do **not** deploy unless all of these are green (CI job `deploy-gate` enforces it on `main`):
`typecheck` · `lint` · `npm run test:security` · `npm run build` · runtime smoke (`npm run scan:smoke`) · Semgrep (no ERROR) · `npm audit --audit-level=high` · secret scan (script + gitleaks). Any critical finding in `VULNERABILITY_REPORT.md` that is open also blocks release.

## 1. Prerequisites
Node.js ≥ 22, a Linux host (build tools for `better-sqlite3`/`@node-rs/argon2` prebuilds), a reverse proxy with TLS 1.2+/HTTP2 (nginx, Caddy, Cloudflare, ALB), persistent disk for `DATABASE_PATH` and `UPLOAD_DIR`.

## 2. Configuration
Copy `.env.example` to `.env` (never commit it).
```bash
openssl rand -base64 32   # APP_ENCRYPTION_KEY
openssl rand -base64 32   # APP_HMAC_KEY
```
Production must have: `NODE_ENV=production`, `SITE_URL=https://<canonical-host>` (used for the CSRF origin allow-list), `COOKIE_SECURE=true`, both keys set (the app refuses to start without them), `UPLOAD_DIR` **outside** the web root, and `TRUST_PROXY=true` **only** if your proxy overwrites `X-Forwarded-For`. Store keys in a secret manager; rotating `APP_ENCRYPTION_KEY` forces admins to re-enrol MFA.

## 3. Build & run
```bash
npm ci
npm run build
# standalone output
cp -r public .next/standalone/public && cp -r .next/static .next/standalone/.next/static
PORT=3000 HOSTNAME=127.0.0.1 node .next/standalone/server.js
```
Run under systemd/PM2/Docker as a non-root user; the DB/upload directories should be mode `0700` and owned by that user. **Run a single instance** (SQLite + in-memory rate limiter, see SA-004) or move to PostgreSQL + Redis before scaling out.

## 4. First admin
```bash
ADMIN_EMAIL=you@company.com npm run admin:create    # prints a one-time password if none supplied
```
Log in at `/admin/login`; MFA enrolment (TOTP) is mandatory on first login. Lost device: `npm run admin:reset-mfa` (host access required).

## 5. Content
`npm run db:seed` loads clearly-labelled **sample** content on first start. Replace/verify every project, figure, news item and document in the admin CMS; only an administrator can publish or mark content verified. Upload official investor documents as PDFs via Admin → Documents (stored outside `public/`, served through an authorising endpoint). Add real vacancies only under Admin → Jobs; the Careers page shows an honest empty state otherwise.

## 6. Reverse-proxy requirements
- Redirect HTTP→HTTPS; send `Strict-Transport-Security` (the app also sends it in production).
- Pass `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`; do not let clients set them.
- Do **not** strip the app's `Content-Security-Policy` (per-request nonce) or cache HTML responses without understanding the nonce.
- Body size limit ≥ 9 MB for `/api/admin/documents`, otherwise small (e.g. 64 KB).
- Optionally add WAF/edge rate limiting in front of `/api/admin/auth/*` and `/api/contact`.

## 7. Backups & monitoring
Back up `DATABASE_PATH` (use `sqlite3 .backup`) and `UPLOAD_DIR` together, encrypted, with restore tests. Ship stdout logs (structured JSON, secrets redacted) to your log platform; alert on `auth.account_locked`, `csrf.*_rejected` spikes. Optional `SECURITY_ALERT_WEBHOOK` (https only).

## 8. Post-deploy verification
```bash
BASE_URL=https://staging.example.com ALLOW_REMOTE=1 EXPECT_HTTPS=1 npm run scan:smoke   # only against systems you own
```
Then run Lighthouse against staging and a manual ASVS L2 review (see `SECURITY_AUDIT.md` §6). Repeat after every dependency update.

## 9. Not provided by this repository
Email delivery of enquiries, SIEM integration, malware scanning of uploads (SA-003), WebAuthn (SA-006), horizontal scaling.

## 10. Install note
`better-sqlite3` 13 ships prebuilt binaries inside the package. If `npm ci` tries to compile it (and fails on a host without access to nodejs.org headers), use `npm ci --ignore-scripts`; the prebuilt `.node` files are used as-is.
