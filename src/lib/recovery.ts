import crypto from "node:crypto";
import { getDb, now } from "./db";
import { hmac } from "./crypto";

// 31-symbol alphabet without look-alikes (no 0/o/1/l/i); 10 symbols ≈ 49.5 bits per code, 10 codes per user.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // 31 symbols
export const CODE_COUNT = 10;

const normalise = (c: string) => c.trim().toLowerCase();
const hashCode = (c: string) => hmac("recovery:" + normalise(c)); // keyed hash: a DB leak does not reveal usable codes

function newCode(): string {
  const pick = () => Array.from({ length: 5 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");
  return `${pick()}-${pick()}`;
}

/** Replaces all existing codes for the user. Plaintext codes are returned ONCE and never stored. */
export function generateRecoveryCodes(userId: number): string[] {
  const db = getDb(), t = now();
  const codes = Array.from({ length: CODE_COUNT }, newCode);
  db.transaction(() => {
    db.prepare("DELETE FROM recovery_codes WHERE user_id = ?").run(userId);
    const ins = db.prepare("INSERT INTO recovery_codes (user_id, code_hash, created_at) VALUES (?,?,?)");
    for (const c of codes) ins.run(userId, hashCode(c), t);
  })();
  return codes;
}

/** Atomically consumes a code. Returns true only for the first use of an existing code. */
export function consumeRecoveryCode(userId: number, code: string): boolean {
  const h = hashCode(code);
  const row = getDb().prepare("SELECT id FROM recovery_codes WHERE user_id = ? AND code_hash = ? AND used_at IS NULL").get(userId, h) as { id: number } | undefined;
  if (!row) return false;
  return getDb().prepare("UPDATE recovery_codes SET used_at = ? WHERE id = ? AND used_at IS NULL").run(now(), row.id).changes === 1;
}

export const remainingRecoveryCodes = (userId: number) =>
  (getDb().prepare("SELECT COUNT(*) AS n FROM recovery_codes WHERE user_id = ? AND used_at IS NULL").get(userId) as { n: number }).n;
