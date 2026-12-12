import { getDb, now } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { checkOrigin, fail, ipHash, json, limited, readJson, safe } from "@/lib/http";
import { contactSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const POST = safe("contact", async (req: Request) => {
  if (!checkOrigin(req)) return fail(403, "Forbidden");
  const rl = limited(req, "contact", 5, 60 * 60 * 1000); if (rl) return rl;
  const p = await readJson(req, contactSchema, 8 * 1024); if (!p.ok) return p.res;
  const d = p.data;
  // Bot heuristics: honeypot filled, or form submitted implausibly fast. Reply identically to humans.
  if (d.website || (d.startedAt && Date.now() - d.startedAt < 2500)) {
    audit(req, null, "contact.bot_suspected", { outcome: "denied" });
    return json({ ok: true }, 202);
  }
  const db = getDb();
  const dedupe = sha256(`${d.email}|${d.type}|${d.message.toLowerCase().replace(/\s+/g, " ")}`);
  const dup = db.prepare("SELECT 1 FROM enquiries WHERE dedupe_hash = ? AND created_at > ?").get(dedupe, now() - 600);
  if (dup) return json({ ok: true }, 200);
  // Global ceiling protects the admin inbox from distributed floods.
  const recent = (db.prepare("SELECT COUNT(*) c FROM enquiries WHERE created_at > ?").get(now() - 3600) as { c: number }).c;
  if (recent >= 300) { audit(req, null, "contact.global_ceiling", { outcome: "denied" }); return fail(503, "Please try again later"); }
  db.prepare("INSERT INTO enquiries (type,name,email,phone,message,dedupe_hash,ip_hash,created_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(d.type, d.name, d.email, d.phone || null, d.message, dedupe, ipHash(req), now());
  return json({ ok: true }, 201);
});
