// Operator-only account recovery (no email-based recovery exists by design):
// ADMIN_EMAIL=you@example.com npm run admin:reset-mfa  -> clears MFA + sessions; user re-enrols at next login.
import { getDb } from "../src/lib/db";
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const db = getDb();
const u = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
if (!u) { console.error("No such user"); process.exit(1); }
db.prepare("UPDATE users SET mfa_enabled = 0, totp_secret_enc = NULL, totp_last_step = 0, failed_logins = 0, locked_until = 0 WHERE id = ?").run(u.id);
db.prepare("DELETE FROM sessions WHERE user_id = ?").run(u.id);
db.prepare("DELETE FROM recovery_codes WHERE user_id = ?").run(u.id);
db.prepare("INSERT INTO audit_log (ts,actor_email,action,target) VALUES (strftime('%s','now'),'operator-cli','auth.mfa_reset',?)").run(String(u.id));
console.log("MFA reset. The user must re-enrol at next login.");
