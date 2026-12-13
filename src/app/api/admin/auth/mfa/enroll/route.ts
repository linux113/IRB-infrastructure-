import QRCode from "qrcode";
import { getDb } from "@/lib/db";
import { encrypt, decrypt } from "@/lib/crypto";
import { generateTotpSecret, otpauthUri, verifyTotp } from "@/lib/totp";
import { guard, sessionCookie, upgradeSession } from "@/lib/auth";
import { json, fail, readJson, safe } from "@/lib/http";
import { codeSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { generateRecoveryCodes } from "@/lib/recovery";

// GET: begin enrolment (stage "enroll" only — reachable only after a correct password)
export const GET = safe("admin.mfa.enroll.begin", async (req: Request) => {
  const g = guard(req, { stage: "enroll" }); if (!g.ok) return g.res;
  const secret = generateTotpSecret();
  getDb().prepare("UPDATE users SET totp_secret_enc = ?, mfa_enabled = 0 WHERE id = ?").run(encrypt(secret), g.ctx.user.id);
  const uri = otpauthUri(secret, g.ctx.user.email);
  return json({ secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) });
});

export const POST = safe("admin.mfa.enroll.confirm", async (req: Request) => {
  const g = guard(req, { stage: "enroll" }); if (!g.ok) return g.res;
  const p = await readJson(req, codeSchema, 512); if (!p.ok) return p.res;
  const db = getDb();
  const row = db.prepare("SELECT totp_secret_enc FROM users WHERE id = ?").get(g.ctx.user.id) as { totp_secret_enc: string | null };
  if (!row?.totp_secret_enc) return fail(409, "Start enrolment first");
  const attempts = (db.prepare("UPDATE sessions SET mfa_attempts = mfa_attempts + 1 WHERE id_hash = ? RETURNING mfa_attempts").get(g.ctx.idHash) as { mfa_attempts: number }).mfa_attempts;
  if (attempts > 5) { db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(g.ctx.idHash); audit(req, g.ctx.user, "auth.mfa_enroll_lockout", { outcome: "failure" }); return fail(401, "Authentication required"); }
  const step = verifyTotp(decrypt(row.totp_secret_enc), p.data.code);
  if (step === null) { audit(req, g.ctx.user, "auth.mfa_enroll_failed", { outcome: "failure" }); return fail(401, "Invalid code"); }
  db.prepare("UPDATE users SET mfa_enabled = 1, totp_last_step = ? WHERE id = ?").run(step, g.ctx.user.id);
  const s = upgradeSession(req, g.ctx);
  audit(req, g.ctx.user, "auth.mfa_enrolled");
  // Shown exactly once; only keyed hashes are stored.
  return json({ ok: true, csrf: s.csrf, recoveryCodes: generateRecoveryCodes(g.ctx.user.id) }, 200, { "Set-Cookie": sessionCookie(s.token, s.maxAge) });
});
