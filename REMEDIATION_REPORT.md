# Remediation Report

| ID | Change | Files | Verification | Result |
|---|---|---|---|---|
| SA-001 | Pin `authTagLength: 16`, reject non-16-byte tags | `src/lib/crypto.ts` | new unit test (round-trip, truncated tag, tampered ciphertext); Semgrep re-scan | **verified fixed** |
| SA-002 | `checkOrigin`: absent Origin allowed only with `Sec-Fetch-Site: same-origin` | `src/lib/http.ts`, `tests/security/authz.test.ts` | 3-case unit test + existing origin-less/cross-origin tests + browser E2E login & MFA enrolment | **verified fixed** |
| SA-007 | Honeypot returns indistinguishable 202; `safeDisplayName` fallback | `src/app/api/contact/route.ts`, `src/lib/uploads.ts` | `tests/security/input.test.ts` | **verified fixed** |
| — | Hydration mismatch on the India map (projected float digits differ Node vs browser) | `src/components/IndiaMap.tsx` | headless Chromium: no console errors on `/map`, `/contact` | fixed (quality defect, not security) |
| — | Footer/About governance links used non-existent anchors | `Footer.tsx`, `lib/site.ts`, `about/page.tsx` | links now use `/investors?tab=…` (supported by the page) | fixed |
| SA-003 | Deep PDF inspection: inflate object streams, decode `#xx` names, fail closed on encryption/uninspectable filters, decompression cap | `src/lib/uploads.ts` | old-vs-new script on two crafted PDFs; 5 tests | **verified fixed** (no AV engine — residual) |
| SA-004 | SQLite-backed sliding-window rate limiter, `BEGIN IMMEDIATE`, fail-closed | `src/lib/rate-limit.ts`, `src/lib/db.ts` | 2 tests incl. restart persistence; existing 429 tests | **verified fixed** for one host (multi-node needs Redis) |
| SA-005 | Production CSP: nonce-only `style-src`, `style-src-attr 'unsafe-inline'` | `src/proxy.ts` | header test; browser run over 8 public pages + admin flows, 0 violations | **partially fixed** (style attributes remain) |
| SA-006 | Single-use recovery codes (issue, consume, regenerate, UI, CLI reset clears) | `src/lib/recovery.ts`, `api/admin/auth/{mfa/enroll,mfa/verify,recovery}`, `admin/login`, `Panels.tsx`, `scripts/reset-mfa.ts` | 5 tests + browser E2E | **verified fixed** (no WebAuthn — enhancement) |
| — | Replace `confirm()`/`alert()` with in-page `<dialog>` | `src/components/admin/dialog.ts`, `Panels.tsx`, `ResourcePanel.tsx` | Semgrep: 0 WARNING; browser: dialog opens, Cancel works | fixed |
| — | `.gitignore` `data/` rule excluded `src/data/` from the repository | `.gitignore`, `src/data/*` | fresh `npm ci` + build | fixed |

## Final verification run (2026-12-12)
- `npm run typecheck` — pass · `npm run lint` — 0 problems · `npm run build` — pass
- `npx vitest run` — 73/73 tests pass (6 files)
- `node scripts/security-smoke.mjs` against the local production build — 27/27
- `npm audit` — 0 vulnerabilities · `node scripts/scan-secrets.mjs` — 0 findings
- Semgrep (local rule clone, 108 files) — 0 ERROR, 0 WARNING; 197 INFO (i18n hints, icon prop spreading, template-string false positives)

No release should be deployed while any of these fail (CI `deploy-gate` job depends on all of them).
