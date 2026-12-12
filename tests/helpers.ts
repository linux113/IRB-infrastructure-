import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Must run before any app module reads configuration.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "irb-test-"));
process.env.DATABASE_PATH = path.join(tmp, "test.db");
process.env.UPLOAD_DIR = path.join(tmp, "uploads");
process.env.COOKIE_SECURE = "false";
process.env.SITE_URL = "http://localhost:3000";
(process.env as Record<string, string>).NODE_ENV = "test";

import { getDb, now } from "@/lib/db";
import { hashPassword } from "@/lib/passwords";
import { generateTotpSecret, totpAt } from "@/lib/totp";
import { encrypt } from "@/lib/crypto";
import { resetRateLimits } from "@/lib/rate-limit";

export const ORIGIN = "http://localhost:3000";
export const PASSWORD = "correct-horse-battery-staple-7";

export interface Opts { method?: string; body?: unknown; raw?: BodyInit; headers?: Record<string, string>; cookie?: string; csrf?: string; origin?: string | null; ip?: string }

export function req(url: string, o: Opts = {}): Request {
  const headers: Record<string, string> = { ...(o.headers || {}) };
  const method = o.method || (o.body !== undefined || o.raw ? "POST" : "GET");
  if (o.origin !== null && method !== "GET") headers["origin"] = o.origin ?? ORIGIN;
  if (o.cookie) headers["cookie"] = o.cookie;
  if (o.csrf) headers["x-csrf-token"] = o.csrf;
  if (o.body !== undefined) headers["content-type"] ??= "application/json";
  return new Request(`${ORIGIN}${url}`, { method, headers, body: o.raw ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined) });
}

export const ctxId = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) });
export const cookieFrom = (res: Response) => (res.headers.get("set-cookie") || "").split(";")[0];

export async function makeUser(email: string, role: "admin" | "editor", mfa = true) {
  const db = getDb();
  const secret = generateTotpSecret();
  const t = now();
  const r = db.prepare("INSERT INTO users (email,password_hash,role,totp_secret_enc,mfa_enabled,created_at,password_changed_at) VALUES (?,?,?,?,?,?,?)")
    .run(email, await hashPassword(PASSWORD), role, mfa ? encrypt(secret) : null, mfa ? 1 : 0, t, t);
  return { id: Number(r.lastInsertRowid), email, secret };
}

/** Complete the real login + MFA flow and return an authenticated session. */
export async function login(email: string, secret: string) {
  const { POST: loginPost } = await import("@/app/api/admin/auth/login/route");
  const { POST: mfaPost } = await import("@/app/api/admin/auth/mfa/verify/route");
  const l = await loginPost(req("/api/admin/auth/login", { body: { email, password: PASSWORD } }));
  if (l.status !== 200) throw new Error("login failed " + l.status);
  const lj = await l.json();
  // Test-only: clear the replay counter so repeated logins inside one 30s window are possible.
  getDb().prepare("UPDATE users SET totp_last_step = 0 WHERE email = ?").run(email);
  const code = totpAt(secret, Math.floor(Date.now() / 30000));
  const m = await mfaPost(req("/api/admin/auth/mfa/verify", { body: { code }, cookie: cookieFrom(l), csrf: lj.csrf }));
  if (m.status !== 200) throw new Error("mfa failed " + m.status);
  const mj = await m.json();
  return { cookie: cookieFrom(m), csrf: mj.csrf as string };
}

export function reset() { resetRateLimits(); getDb().prepare("UPDATE users SET failed_logins=0, locked_until=0").run(); }
export { getDb };
