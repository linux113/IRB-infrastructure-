import { z } from "zod";
import { env } from "./env";
import { hmac } from "./crypto";
import { log } from "./logger";
import { rateLimit } from "./rate-limit";

export const MAX_JSON_BYTES = 32 * 1024;

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
export const fail = (status: number, error: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) =>
  json({ error, ...extra }, status, headers);

export function clientIp(req: Request): string {
  if (env.trustProxy) {
    const xff = req.headers.get("x-forwarded-for");
    if (xff) return xff.split(",").pop()!.trim().slice(0, 64); // last hop = appended by our trusted proxy
    const real = req.headers.get("x-real-ip");
    if (real) return real.slice(0, 64);
  }
  return "direct";
}
export const ipHash = (req: Request) => hmac(clientIp(req)).slice(0, 32);

/** CSRF defence-in-depth: require a matching Origin, or (if absent) browser-set Sec-Fetch-Site: same-origin. */
export function checkOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const site0 = req.headers.get("sec-fetch-site");
  // Sec-Fetch-Site is a forbidden header (page scripts cannot set it); "same-origin" is trustworthy even if a client omits Origin.
  if (!origin) return site0 === "same-origin";
  const allowed = new Set([env.siteOrigin]);
  if (!env.isProd) { const host = req.headers.get("host"); if (host) { allowed.add(`http://${host}`); allowed.add(`https://${host}`); } }
  const site = req.headers.get("sec-fetch-site");
  if (site && !["same-origin", "none"].includes(site)) return false;
  return allowed.has(origin);
}

export type Parsed<T> = { ok: true; data: T } | { ok: false; res: Response };

/** Reads a bounded JSON body and validates it against a strict zod schema. */
export async function readJson<S extends z.ZodTypeAny>(req: Request, schema: S, maxBytes = MAX_JSON_BYTES): Promise<Parsed<z.infer<S>>> {
  const ct = req.headers.get("content-type") || "";
  if (!ct.toLowerCase().startsWith("application/json")) return { ok: false, res: fail(415, "Content-Type must be application/json") };
  const len = Number(req.headers.get("content-length") || "0");
  if (len > maxBytes) return { ok: false, res: fail(413, "Payload too large") };
  let text: string;
  try {
    const buf = new Uint8Array(await req.arrayBuffer());
    if (buf.byteLength > maxBytes) return { ok: false, res: fail(413, "Payload too large") };
    text = new TextDecoder().decode(buf);
  } catch { return { ok: false, res: fail(400, "Unreadable body") }; }
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, res: fail(400, "Invalid JSON") }; }
  const r = schema.safeParse(raw);
  if (!r.success) return { ok: false, res: fail(422, "Validation failed", { issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }) };
  return { ok: true, data: r.data };
}

export function limited(req: Request, bucket: string, limit: number, windowMs: number): Response | null {
  const r = rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  if (r.ok) return null;
  log("security", "rate_limited", { bucket, ip: ipHash(req) });
  return fail(429, "Too many requests", {}, { "Retry-After": String(r.retryAfter) });
}

/** Wrap a handler so unexpected errors never leak internals. */
export function safe<A extends unknown[]>(name: string, fn: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    try { return await fn(...a); } catch (e) {
      log("error", "unhandled", { route: name, message: e instanceof Error ? e.message : "unknown" });
      return fail(500, "Internal server error");
    }
  };
}

export function parseId(v: string): number | null {
  return /^[1-9]\d{0,9}$/.test(v) ? Number(v) : null;
}
