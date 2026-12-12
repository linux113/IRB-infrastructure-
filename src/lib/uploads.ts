import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { env } from "./env";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Content sniffing — never trust the extension or the client-declared MIME type. */
export function sniffPdf(buf: Buffer): boolean {
  if (buf.length < 8 || buf.subarray(0, 5).toString("latin1") !== "%PDF-") return false;
  const tail = buf.subarray(Math.max(0, buf.length - 1024)).toString("latin1");
  if (!tail.includes("%%EOF")) return false;
  // Reject PDFs carrying active content.
  const head = buf.toString("latin1");
  return !/\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA)\b/.test(head);
}

export function safeDisplayName(original: string): string {
  const base = path.basename(original).replace(/\.[^.]*$/, "").normalize("NFKD").replace(/[^A-Za-z0-9._ -]/g, "").replace(/\s+/g, "-").replace(/^[.\-\s]+/, "").slice(0, 80);
  if (!/[A-Za-z0-9]/.test(base)) return "document.pdf";
  return `${base.replace(/\.+$/, "")}.pdf`;
}

export function storeFile(buf: Buffer): { key: string; sha256: string } {
  fs.mkdirSync(env.uploadDir, { recursive: true, mode: 0o700 });
  const key = crypto.randomBytes(24).toString("hex") + ".pdf";
  fs.writeFileSync(path.join(env.uploadDir, key), buf, { mode: 0o600, flag: "wx" });
  return { key, sha256: crypto.createHash("sha256").update(buf).digest("hex") };
}

/** Only keys we generated (hex + .pdf) can ever resolve to a path — blocks traversal by construction. */
export function resolveKey(key: string): string | null {
  if (!/^[a-f0-9]{48}\.pdf$/.test(key)) return null;
  const full = path.join(env.uploadDir, key);
  return full.startsWith(env.uploadDir + path.sep) ? full : null;
}
export function removeFile(key: string) {
  const p = resolveKey(key);
  if (p) { try { fs.unlinkSync(p); } catch { /* already gone */ } }
}
