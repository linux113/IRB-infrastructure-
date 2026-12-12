# Remediation Report

| ID | Change | Files | Verification | Result |
|---|---|---|---|---|
| SA-001 | Pin `authTagLength: 16`, reject non-16-byte tags | `src/lib/crypto.ts` | new unit test (round-trip, truncated tag, tampered ciphertext); Semgrep re-scan | **verified fixed** |
| SA-002 | `checkOrigin`: absent Origin allowed only with `Sec-Fetch-Site: same-origin` | `src/lib/http.ts`, `tests/security/authz.test.ts` | 3-case unit test + existing origin-less/cross-origin tests + browser E2E login & MFA enrolment | **verified fixed** |
| SA-007 | Honeypot returns indistinguishable 202; `safeDisplayName` fallback | `src/app/api/contact/route.ts`, `src/lib/uploads.ts` | `tests/security/input.test.ts` | **verified fixed** |
| — | Hydration mismatch on the India map (projected float digits differ Node vs browser) | `src/components/IndiaMap.tsx` | headless Chromium: no console errors on `/map`, `/contact` | fixed (quality defect, not security) |
| — | Footer/About governance links used non-existent anchors | `Footer.tsx`, `lib/site.ts`, `about/page.tsx` | links now use `/investors?tab=…` (supported by the page) | fixed |
| SA-003…006 | **Open** — see `VULNERABILITY_REPORT.md` for recommended work | — | — | **not fixed** |

## Final verification run (2026-12-12)
- `npm run typecheck` — pass · `npm run lint` — 0 problems · `npm run build` — pass
- `npx vitest run` — 60/60 tests pass (5 files)
- `node scripts/security-smoke.mjs` against the local production build — 27/27
- `npm audit` — 0 vulnerabilities · `node scripts/scan-secrets.mjs` — 0 findings
- Semgrep (local rule clone) — 0 ERROR after SA-001 fix; 5 WARNING + 189 INFO listed as informational

No release should be deployed while any of these fail (CI `deploy-gate` job depends on all of them).
