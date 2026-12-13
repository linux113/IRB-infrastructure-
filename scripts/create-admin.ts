// Usage: ADMIN_EMAIL=you@example.com npm run admin:create   (password is prompted or generated)
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { getDb, now } from "../src/lib/db";
import { hashPassword, passwordProblems } from "../src/lib/passwords";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Set ADMIN_EMAIL to a valid address");
  let password = process.env.ADMIN_PASSWORD || "";
  let generated = false;
  if (!password && process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question("Password (blank = generate): "); rl.close();
  }
  if (!password) { password = crypto.randomBytes(18).toString("base64url"); generated = true; }
  const problems = passwordProblems(password, email);
  if (problems.length) throw new Error("Password policy: " + problems.join("; "));
  const t = now();
  getDb().prepare("INSERT INTO users (email,password_hash,role,created_at,password_changed_at) VALUES (?,?,'admin',?,?)").run(email, await hashPassword(password), t, t);
  console.log(`Admin ${email} created. MFA enrolment is mandatory at first login.`);
  if (generated) console.log(`One-time password (shown once, store it securely): ${password}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
