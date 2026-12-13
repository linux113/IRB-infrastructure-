import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { env } from "./env";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

// Names that make a PDF "active" (script, auto-launch, embedded payloads, forms that submit, rich media).
const ACTIVE = /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA|RichMedia|XFA|SubmitForm|ImportData|Movie|Sound)(?![A-Za-z0-9])/;
// Stream filters we can neither inflate nor inspect when they wrap an object stream -> refuse (fail closed).
const UNINSPECTABLE_FILTER = /\/(ASCIIHexDecode|AHx|ASCII85Decode|A85|LZWDecode|LZW|RunLengthDecode|RL|Crypt)(?![A-Za-z0-9])/;
const MAX_INFLATED = 16 * 1024 * 1024, MAX_TOTAL_INFLATED = 64 * 1024 * 1024;

/** PDF names may be written with #xx hex escapes (e.g. /J#61vaScript) — decode before matching. */
const unescapeNames = (t: string) => t.replace(/#([0-9a-fA-F]{2})/g, (_m, h: string) => String.fromCharCode(parseInt(h, 16)));

export function inspectPdf(buf: Buffer): { ok: true } | { ok: false; reason: string } {
  if (buf.length < 8 || buf.subarray(0, 5).toString("latin1") !== "%PDF-") return { ok: false, reason: "not a PDF" };
  if (!buf.subarray(Math.max(0, buf.length - 1024)).toString("latin1").includes("%%EOF")) return { ok: false, reason: "truncated PDF" };
  const text = unescapeNames(buf.toString("latin1"));
  if (/\/Encrypt(?![A-Za-z0-9])/.test(text)) return { ok: false, reason: "encrypted PDFs cannot be inspected" };
  if (ACTIVE.test(text)) return { ok: false, reason: "active content" };
  // Objects can hide inside compressed object streams (PDF 1.5+): inflate each one and scan its contents too.
  let total = 0, from = 0;
  for (;;) {
    const at = text.indexOf("stream", from); if (at < 0) break;
    from = at + 6;
    if (text[at - 1] === "d") continue; // "endstream"
    const objAt = text.lastIndexOf("obj", at); const dict = objAt >= 0 ? text.slice(objAt, at) : "";
    if (!/\/ObjStm(?![A-Za-z0-9])/.test(dict)) continue;
    if (UNINSPECTABLE_FILTER.test(dict)) return { ok: false, reason: "object stream uses an uninspectable filter" };
    let s = at + 6; if (buf[s] === 0x0d) s++; if (buf[s] === 0x0a) s++;
    const e = text.indexOf("endstream", s); if (e < 0) return { ok: false, reason: "malformed stream" };
    let body: string;
    try {
      const out = /\/(FlateDecode|Fl)(?![A-Za-z0-9])/.test(dict) ? inflateSync(buf.subarray(s, e), { maxOutputLength: MAX_INFLATED }) : buf.subarray(s, e);
      total += out.length; if (total > MAX_TOTAL_INFLATED) return { ok: false, reason: "decompressed size too large" };
      body = unescapeNames(out.toString("latin1"));
    } catch { return { ok: false, reason: "unreadable object stream" }; }
    if (ACTIVE.test(body)) return { ok: false, reason: "active content (compressed)" };
  }
  return { ok: true };
}

/** Content sniffing — never trust the extension or the client-declared MIME type. */
export const sniffPdf = (buf: Buffer): boolean => inspectPdf(buf).ok;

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
