# Performance Report (Lighthouse)

**Date:** 2026-12-12 · **Tool:** Lighthouse (npm `lighthouse`, headless Chromium 158 from `@sparticuz/chromium`) · **Target:** local production build (`next start`, localhost) · **Throttling:** Lighthouse "simulate" defaults (mobile: Moto-class 4× CPU / slow-4G; desktop preset).

> **Limits of this measurement.** The sandbox has 2 CPUs and no GPU: WebGL runs on a CPU software rasteriser (SwiftShader), so the desktop home page — which lazy-loads the 3D hero — is *pessimistic*. Localhost removes real network latency/CDN effects. Treat the numbers as a regression baseline, not production truth. Re-run on the staging URL behind your CDN before launch.

| Form | Page | Perf | A11y | Best-practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| mobile | `/` | n/a* | 100 | 100 | 100 | 0.9 s | 3.4 s | 350 ms | 0.001 |
| mobile | `/projects` | 98 | 99 | 100 | 100 | 0.9 s | 2.0 s | 130 ms | 0 |
| mobile | `/investors` | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 40 ms | 0 |
| mobile | `/contact` | 98 | 100 | 100 | 100 | 0.8 s | 0.8 s | 170 ms | 0 |
| desktop | `/` | 65 | 100 | 100 | 100 | 1.0 s | 2.7 s | 290 ms | 0.001 |
| desktop | `/projects` | 72 | 99 | 100 | 100 | 1.0 s | 2.7 s | 240 ms | 0 |
| desktop | `/investors` | 95 | 100 | 100 | 100 | 1.0 s | 1.0 s | 70 ms | 0 |
| desktop | `/contact` | 91 | 100 | 100 | 100 | 0.9 s | 0.9 s | 160 ms | 0 |

\* **Mobile home: no performance score.** Lighthouse aborted the Speed Index/metrics audits with `SPEEDINDEX_OF_ZERO` ("Chrome didn't collect any screenshots") on three consecutive runs, so the composite score is null. It is **not** a score of 0. The individual metrics above did compute (second run: FCP 1.0 s, LCP 1.6 s, TBT 130 ms, CLS 0.001, TTI 4.6 s); run-to-run variance is large in this sandbox. I did not work around the tool error.

## Observations
- Accessibility 99–100, best-practices 100, SEO 100 on every page. Open a11y items: `label-content-name-mismatch` (visible label text vs. `aria-label` on a few controls) on all pages; `heading-order` on `/projects`.
- CLS ≈ 0; no layout shift from fonts (self-hosted variable fonts via @fontsource, which ships `font-display: swap`) or images (explicit sizes).
- Desktop LCP on `/` and `/projects` is the full-bleed hero photograph (~280 KB JPEG); desktop TBT on `/` includes WebGL scene setup on a CPU rasteriser.

## Built-in performance safeguards
- 3D hero is **lazy-loaded**: a static photo renders first; Three.js is only fetched on capable, non-reduced-motion devices ≥768 px wide (`navigator.hardwareConcurrency`, `prefers-reduced-motion`). Mobile never downloads the 3D bundle.
- Project-detail 3D model is a client-only dynamic import (separate chunk, skeleton placeholder while loading).
- `next/image` (AVIF/WebP), self-hosted fonts, no third-party scripts, India map is a 48 KB inline-able GeoJSON (simplified).
- Animations respect `prefers-reduced-motion`; page transitions are short fades.

## Suggested next steps (not done)
1. Re-run Lighthouse on staging (real GPU, CDN, HTTP/2/3) — at least 5 runs per page, report medians.
2. Add `fetchpriority="high"` / preload for the hero image; consider a smaller mobile hero variant.
3. Pages are `force-dynamic` because of the per-request CSP nonce; if edge caching is required, move to hash-based CSP or cache at the CDN with nonce injection.
4. Wire `npm run build` + Lighthouse CI as a non-blocking budget check.
