# IRB Infrastructure — corporate website

Premium, cinematic corporate website recreating the 10-section IRB Infrastructure storyboard (Home, About, Projects, India Map, Investors, Sustainability, Media, Careers, Contact, Footer) with a secure admin CMS.

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind 4 · Framer Motion · GSAP · Three.js / React Three Fiber (lazy-loaded) · Node route handlers · SQLite · Argon2id · TOTP MFA.

```bash
cp .env.example .env        # fill APP_ENCRYPTION_KEY / APP_HMAC_KEY (openssl rand -base64 32)
npm ci
npm run dev                 # http://localhost:3000
ADMIN_EMAIL=you@example.com npm run admin:create
npm run check               # typecheck + lint + tests
npm run test:security       # security regression suite
npm run build && npm start
npm run scan:smoke          # local HTTP security smoke checks (localhost only by default)
```

## Content honesty
Figures, projects, news and documents shipped in the seed are **placeholders** (flagged "sample"/"unverified" in the UI) — replace via `/admin` before launch. No job vacancies are fabricated. Official documents go through the secure document manager.

## Documents
`SECURITY_AUDIT.md` · `VULNERABILITY_REPORT.md` · `REMEDIATION_REPORT.md` · `PERFORMANCE_REPORT.md` · `DEPLOYMENT_GUIDE.md`

## Credits
India state outlines derived from [datameet/maps](https://github.com/datameet/maps) (MIT licence), simplified. Hero/section imagery is AI-generated illustration, not official IRB photography. This is an independent build; "IRB" marks belong to their owner.
