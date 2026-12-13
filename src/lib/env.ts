import crypto from "node:crypto";
import path from "node:path";

const isProd = () => process.env.NODE_ENV === "production";

function b64Key(name: string, bytes: number): Buffer {
  const raw = process.env[name];
  if (raw) {
    const buf = Buffer.from(raw, "base64");
    if (buf.length < bytes) throw new Error(`${name} must decode to at least ${bytes} bytes`);
    return buf.subarray(0, Math.max(bytes, 32));
  }
  if (isProd() && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(`${name} is required in production`);
  }
  // Development / test only: deterministic key derived from a constant. NEVER used in production.
  return crypto.createHash("sha256").update(`dev-only-${name}`).digest();
}

export const env = {
  get isProd() {
    return isProd();
  },
  get siteUrl(): string {
    return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  },
  get siteOrigin(): string {
    return new URL(this.siteUrl).origin;
  },
  get dbPath(): string {
    return path.resolve(process.env.DATABASE_PATH || "./data/irb.db");
  },
  get uploadDir(): string {
    return path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
  },
  get encryptionKey(): Buffer {
    return b64Key("APP_ENCRYPTION_KEY", 32).subarray(0, 32);
  },
  get hmacKey(): Buffer {
    return b64Key("APP_HMAC_KEY", 32);
  },
  get trustProxy(): boolean {
    return process.env.TRUST_PROXY === "true";
  },
  get cookieSecure(): boolean {
    return process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : isProd();
  },
  get alertWebhook(): string | null {
    const u = process.env.SECURITY_ALERT_WEBHOOK;
    return u && u.startsWith("https://") ? u : null;
  },
};
