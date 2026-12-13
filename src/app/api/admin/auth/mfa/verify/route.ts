import { getDb } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";
import { guard, sessionCookie, upgradeSession } from "@/lib/auth";
import { json, fail, readJson, safe, limited } from "@/lib/http";
import { mfaLoginSchema } from "@/lib/validation";
import { consumeRecoveryCode } from "@/lib/recovery";
import { audit } from "@/lib/audit";
import { alert } from "@/lib/logger";

export const POST = safe("admin.mfa.verify", async (req: Request) => {
  const g = guard(req, { stage: "mfa" }); if (!g.ok) return g.res;
  const rl = limited(req, "mfa", 20, 15 * 60_000); if (rl) return rl;
  const p = await readJson(req, mfaLoginSchema, 512); if (!p.ok) return p.res;
  const db = getDb();
  const attempts = (db.prepare("UPDATE sessions SET mfa_attempts = mfa_attempts + 1 WHERE id_hash = ? RETURNING mfa_attempts").get(g.ctx.idHash) as { mfa_attempts: number }).mfa_attempts;
  if (attempts > 5) {
    db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(g.ctx.idHash);
    audit(req, g.ctx.user, "auth.mfa_lockout", { outcome: "failure" });
    void alert("mfa_bruteforce_suspected", { userId: g.ctx.user.id });
    return fail(401, "Authentication required");
  }
  if (p.data.code.includes("-")) {
    // Single-use recovery code (lost authenticator). Same attempt budget and audit trail as TOTP.
    if (!consumeRecoveryCode(g.ctx.user.id, p.data.code)) { audit(req, g.ctx.user, "auth.recovery_code_failed", { outcome: "failure" }); return fail(401, "Invalid code"); }
    audit(req, g.ctx.user, "auth.recovery_code_used");
    void alert("recovery_code_used", { userId: g.ctx.user.id });
  } else {
    const u = db.prepare("SELECT totp_secret_enc, totp_last_step FROM users WHERE id = ?").get(g.ctx.user.id) as { totp_secret_enc: string; totp_last_step: number };
    const step = verifyTotp(decrypt(u.totp_secret_enc), p.data.code);
    // step <= last used step => replayed code
    if (step === null || step <= u.totp_last_step) { audit(req, g.ctx.user, "auth.mfa_failed", { outcome: "failure" }); return fail(401, "Invalid code"); }
    db.prepare("UPDATE users SET totp_last_step = ? WHERE id = ?").run(step, g.ctx.user.id);
  }
  const s = upgradeSession(req, g.ctx);
  audit(req, g.ctx.user, "auth.login_success");
  return json({ ok: true, csrf: s.csrf }, 200, { "Set-Cookie": sessionCookie(s.token, s.maxAge) });
});
