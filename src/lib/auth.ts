import { getDb, now } from "./db";
import { env } from "./env";
import { randomToken, sha256, safeEqual } from "./crypto";
import { ipHash, fail, checkOrigin } from "./http";
import { audit } from "./audit";

export type Role = "admin" | "editor";
export type Stage = "mfa" | "enroll" | "full";
export interface SessionCtx {
  idHash: string; stage: Stage; csrf: string; mfaAttempts: number;
  user: { id: number; email: string; role: Role; mfaEnabled: boolean };
}

export const COOKIE_NAME = () => (env.cookieSecure ? "__Host-irb_session" : "irb_session");
const IDLE_S = 30 * 60, ABSOLUTE_S = 8 * 3600, PRE_MFA_S = 10 * 60;

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function sessionCookie(token: string, maxAgeS: number) {
  return `${COOKIE_NAME()}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeS}${env.cookieSecure ? "; Secure" : ""}`;
}
export const clearCookie = () => sessionCookie("", 0);

export function createSession(req: Request, userId: number, stage: Stage): { token: string; csrf: string; maxAge: number } {
  const token = randomToken(32);
  const csrf = randomToken(24);
  const t = now();
  const life = stage === "full" ? ABSOLUTE_S : PRE_MFA_S;
  getDb().prepare("INSERT INTO sessions (id_hash,user_id,stage,csrf,created_at,last_seen,expires_at,ip_hash,ua) VALUES (?,?,?,?,?,?,?,?,?)")
    .run(sha256(token), userId, stage, csrf, t, t, t + life, ipHash(req), (req.headers.get("user-agent") || "").slice(0, 200));
  return { token, csrf, maxAge: life };
}

export function destroySessionByToken(token: string) {
  getDb().prepare("DELETE FROM sessions WHERE id_hash = ?").run(sha256(token));
}
export const destroyUserSessions = (userId: number, exceptHash?: string) =>
  getDb().prepare("DELETE FROM sessions WHERE user_id = ? AND id_hash != ?").run(userId, exceptHash || "");

export function getSession(req: Request): SessionCtx | null {
  const token = readCookie(req, COOKIE_NAME());
  if (!token || token.length < 20 || token.length > 100) return null;
  const db = getDb();
  const idHash = sha256(token);
  const row = db.prepare(`SELECT s.stage, s.csrf, s.mfa_attempts, s.last_seen, s.expires_at, u.id uid, u.email, u.role, u.mfa_enabled, u.disabled
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`).get(idHash) as
    | { stage: Stage; csrf: string; mfa_attempts: number; last_seen: number; expires_at: number; uid: number; email: string; role: Role; mfa_enabled: number; disabled: number } | undefined;
  if (!row) return null;
  const t = now();
  const idleLimit = row.stage === "full" ? IDLE_S : PRE_MFA_S;
  if (row.disabled || row.expires_at <= t || t - row.last_seen > idleLimit) {
    db.prepare("DELETE FROM sessions WHERE id_hash = ?").run(idHash);
    return null;
  }
  if (t - row.last_seen > 30) db.prepare("UPDATE sessions SET last_seen = ? WHERE id_hash = ?").run(t, idHash);
  return { idHash, stage: row.stage, csrf: row.csrf, mfaAttempts: row.mfa_attempts,
    user: { id: row.uid, email: row.email, role: row.role, mfaEnabled: !!row.mfa_enabled } };
}

export interface GuardOpts { roles?: Role[]; stage?: Stage; csrf?: boolean }
export type Guarded = { ok: true; ctx: SessionCtx } | { ok: false; res: Response };

/** Server-side authentication + authorisation + CSRF for every admin API route. */
export function guard(req: Request, opts: GuardOpts = {}): Guarded {
  const stage = opts.stage ?? "full";
  const unsafe = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  const ctx = getSession(req);
  if (!ctx || ctx.stage !== stage) {
    if (ctx) audit(req, ctx.user, "authz.stage_violation", { outcome: "denied", target: new URL(req.url).pathname });
    return { ok: false, res: fail(401, "Authentication required") };
  }
  if (unsafe && opts.csrf !== false) {
    if (!checkOrigin(req)) { audit(req, ctx.user, "csrf.origin_rejected", { outcome: "denied", target: new URL(req.url).pathname }); return { ok: false, res: fail(403, "Forbidden") }; }
    const sent = req.headers.get("x-csrf-token") || "";
    if (!sent || !safeEqual(sent, ctx.csrf)) { audit(req, ctx.user, "csrf.token_rejected", { outcome: "denied", target: new URL(req.url).pathname }); return { ok: false, res: fail(403, "Forbidden") }; }
  }
  if (opts.roles && !opts.roles.includes(ctx.user.role)) {
    audit(req, ctx.user, "authz.role_denied", { outcome: "denied", target: `${req.method} ${new URL(req.url).pathname}` });
    return { ok: false, res: fail(403, "Forbidden") };
  }
  return { ok: true, ctx };
}

/** Promote a pre-MFA session to a full session. The identifier is rotated (session-fixation defence). */
export function upgradeSession(req: Request, ctx: SessionCtx) {
  getDb().prepare("DELETE FROM sessions WHERE id_hash = ?").run(ctx.idHash);
  return createSession(req, ctx.user.id, "full");
}
