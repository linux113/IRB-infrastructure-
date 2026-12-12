// Sliding-window limiter held in process memory. For multi-instance deployments swap the Map
// for Redis (same interface) — documented in DEPLOYMENT_GUIDE.md.
const buckets = new Map<string, number[]>();
let lastSweep = Date.now();

export interface LimitResult { ok: boolean; remaining: number; retryAfter: number }

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > 3_600_000) buckets.delete(k);
  }
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, remaining: 0, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  return { ok: true, remaining: limit - hits.length, retryAfter: 0 };
}

export const resetRateLimits = () => buckets.clear();
