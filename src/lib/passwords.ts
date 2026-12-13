import { hash, verify } from "@node-rs/argon2";

// OWASP-recommended Argon2id parameters (19 MiB, t=2, p=1 is the minimum; we use 64 MiB / t=3).
const OPTS = { algorithm: 2 as const /* Argon2id */, memoryCost: 65536, timeCost: 3, parallelism: 1, outputLen: 32 };

export const hashPassword = (pw: string) => hash(pw, OPTS);
export async function verifyPassword(stored: string, pw: string): Promise<boolean> {
  try { return await verify(stored, pw); } catch { return false; }
}

let dummy: Promise<string> | null = null;
/** Run a verification against a dummy hash so unknown accounts cost the same time as known ones. */
export async function burnVerify(pw: string) {
  dummy ??= hashPassword("dummy-password-for-timing-equalisation");
  await verifyPassword(await dummy, pw);
}

const COMMON = new Set(["password123456", "123456789012", "qwertyuiopas", "administrator", "irbinfrastructure", "welcome12345", "changeme1234"]);

/** NIST 800-63B / ASVS 5.0 style: length over composition, block trivially guessable values. */
export function passwordProblems(pw: string, email = ""): string[] {
  const issues: string[] = [];
  if (pw.length < 12) issues.push("Use at least 12 characters");
  if (pw.length > 128) issues.push("Use at most 128 characters");
  if (COMMON.has(pw.toLowerCase())) issues.push("Password is too common");
  if (/^(.)\1+$/.test(pw)) issues.push("Password must not be a single repeated character");
  const local = email.split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && pw.toLowerCase().includes(local)) issues.push("Password must not contain your email name");
  if (new Set(pw).size < 6) issues.push("Use more distinct characters");
  return issues;
}
