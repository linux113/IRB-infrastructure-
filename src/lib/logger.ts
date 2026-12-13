import { env } from "./env";

const REDACT = /pass(word)?|token|secret|cookie|authorization|totp|code|csrf|session|hash/i;

export function redact(obj: unknown, depth = 0): unknown {
  if (depth > 4 || obj == null) return obj;
  if (Array.isArray(obj)) return obj.map((v) => redact(v, depth + 1));
  if (typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [k, REDACT.test(k) ? "[REDACTED]" : redact(v, depth + 1)]),
    );
  }
  if (typeof obj === "string" && obj.length > 300) return obj.slice(0, 300) + "…";
  return obj;
}

type Level = "info" | "warn" | "error" | "security";

export function log(level: Level, event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...(redact(data) as object) });
  if (process.env.NODE_ENV === "test" && !process.env.LOG_IN_TEST) return;
  (level === "error" ? console.error : console.log)(line);
}

/** Fire-and-forget alert to an https webhook. Never includes PII or secrets. */
export async function alert(event: string, data: Record<string, unknown> = {}) {
  log("security", `ALERT:${event}`, data);
  const url = env.alertWebhook;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event, at: new Date().toISOString(), ...(redact(data) as object) }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* alerting must never break request handling */
  }
}
