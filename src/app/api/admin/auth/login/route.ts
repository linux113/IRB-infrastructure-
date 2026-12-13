import { getDb, now } from "@/lib/db";
import { checkOrigin, clientIp, fail, json, limited, readJson, safe } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { burnVerify, verifyPassword } from "@/lib/passwords";
import { COOKIE_NAME, createSession, destroySessionByToken, readCookie, sessionCookie } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { alert } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";

const MAX_FAILS = 5, LOCK_S = 15 * 60;
const GENERIC = () => fail(401, "Invalid email or password");

export const POST = safe("admin.login", async (req: Request) => {
  if (!checkOrigin(req)) return fail(403, "Forbidden");
  const rl = limited(req, "login-ip", 15, 15 * 60_000); if (rl) return rl;
  const p = await readJson(req, loginSchema, 2048); if (!p.ok) return p.res;
  const { email, password } = p.data;
  // Per-account throttle (also stops distributed credential-stuffing against one account).
  if (!rateLimit(`login-acct:${email}`, 20, 15 * 60_000).ok) { audit(req, { id: null, email }, "auth.login_throttled", { outcome: "denied" }); return fail(429, "Too many requests", {}, { "Retry-After": "900" }); }

  const db = getDb();
  const u = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
    | { id: number; email: string; password_hash: string; mfa_enabled: number; failed_logins: number; locked_until: number; disabled: number } | undefined;
  if (!u) { await burnVerify(password); audit(req, { id: null, email }, "auth.login_failed", { outcome: "failure", detail: { reason: "unknown_user" } }); return GENERIC(); }

  const locked = u.locked_until > now();
  const valid = await verifyPassword(u.password_hash, password);
  if (locked || u.disabled || !valid) {
    if (!locked && !u.disabled) {
      const fails = u.failed_logins + 1;
      if (fails >= MAX_FAILS) {
        db.prepare("UPDATE users SET failed_logins = 0, locked_until = ? WHERE id = ?").run(now() + LOCK_S, u.id);
        audit(req, u, "auth.account_locked", { outcome: "failure" });
        void alert("account_locked", { userId: u.id, ip: clientIp(req) === "direct" ? "direct" : "proxied" });
      } else db.prepare("UPDATE users SET failed_logins = ? WHERE id = ?").run(fails, u.id);
    }
    audit(req, u, "auth.login_failed", { outcome: "failure", detail: { reason: locked ? "locked" : u.disabled ? "disabled" : "bad_password" } });
    return GENERIC();
  }

  db.prepare("UPDATE users SET failed_logins = 0, locked_until = 0 WHERE id = ?").run(u.id);
  const old = readCookie(req, COOKIE_NAME()); if (old) destroySessionByToken(old);
  const stage = u.mfa_enabled ? "mfa" : "enroll";
  const s = createSession(req, u.id, stage);
  audit(req, u, "auth.password_ok", { detail: { next: stage } });
  return json({ next: stage, csrf: s.csrf }, 200, { "Set-Cookie": sessionCookie(s.token, s.maxAge) });
});
