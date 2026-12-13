// Sliding-window rate limiter persisted in SQLite so counters survive restarts and are shared by every
// process/replica that uses the same database file. Writes run in BEGIN IMMEDIATE transactions, so concurrent
// processes cannot both slip under the limit. (Multi-HOST deployments should use a networked store — see DEPLOYMENT_GUIDE.md.)
import { getDb } from "./db";

export interface LimitResult { ok: boolean; remaining: number; retryAfter: number }

const MAX_RETENTION_MS = 3_600_000; // no limiter in this app uses a window longer than 1 hour
let lastSweep = 0;

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  const db = getDb();
  const tx = db.transaction((): LimitResult => {
    if (now - lastSweep > 60_000) { lastSweep = now; db.prepare("DELETE FROM rate_hits WHERE ts < ?").run(now - MAX_RETENTION_MS); }
    const row = db.prepare("SELECT COUNT(*) AS n, MIN(ts) AS oldest FROM rate_hits WHERE key = ? AND ts > ?").get(key, now - windowMs) as { n: number; oldest: number | null };
    if (row.n >= limit) return { ok: false, remaining: 0, retryAfter: Math.max(1, Math.ceil((windowMs - (now - (row.oldest ?? now))) / 1000)) };
    db.prepare("INSERT INTO rate_hits (key, ts) VALUES (?, ?)").run(key, now);
    return { ok: true, remaining: limit - row.n - 1, retryAfter: 0 };
  });
  try { return tx.immediate(); }
  catch { return { ok: false, remaining: 0, retryAfter: 5 }; } // fail closed if the store is unavailable
}

export const resetRateLimits = () => { lastSweep = 0; getDb().prepare("DELETE FROM rate_hits").run(); };
