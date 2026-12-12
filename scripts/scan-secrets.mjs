// Lightweight, dependency-free secret scan over git-tracked files (CI also runs gitleaks).
// Exit code 1 when a likely secret or a tracked .env file is found.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\0").filter(Boolean);
const RULES = [
  ["private key block", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ["AWS access key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{30,}\b/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Stripe live key", /\b[sr]k_live_[0-9a-zA-Z]{20,}\b/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}\b/],
  ["hard-coded secret assignment", /\b(?:APP_ENCRYPTION_KEY|APP_HMAC_KEY|SESSION_SECRET|DB_PASSWORD|API_KEY)\s*=\s*["']?[A-Za-z0-9+/=_-]{24,}/],
];
const SKIP = /(^|\/)(package-lock\.json|.*\.(png|jpe?g|webp|ico|woff2?|pdf))$/i;
let hits = 0;
for (const f of files) {
  if (/(^|\/)\.env(\.[^/]*)?$/.test(f) && !f.endsWith(".env.example")) { console.error(`TRACKED ENV FILE: ${f}`); hits++; continue; }
  if (SKIP.test(f) || !fs.existsSync(f)) continue;
  let txt; try { txt = fs.readFileSync(f, "utf8"); } catch { continue; }
  txt.split("\n").forEach((line, i) => {
    for (const [name, re] of RULES) if (re.test(line)) { console.error(`${f}:${i + 1}: possible ${name}`); hits++; }
  });
}
console.log(`secret scan: ${files.length} files checked, ${hits} finding(s)`);
process.exit(hits ? 1 : 0);
