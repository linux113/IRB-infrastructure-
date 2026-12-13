import { getDb } from "@/lib/db";
import { guard } from "@/lib/auth";
import { fail, json, limited, readJson, safe } from "@/lib/http";
import { recoverySchema } from "@/lib/validation";
import { verifyPassword } from "@/lib/passwords";
import { audit } from "@/lib/audit";
import { generateRecoveryCodes, remainingRecoveryCodes } from "@/lib/recovery";

export const GET = safe("admin.recovery.count", async (req: Request) => {
  const g = guard(req); if (!g.ok) return g.res;
  return json({ remaining: remainingRecoveryCodes(g.ctx.user.id) });
});

// Regenerating invalidates every previous code; requires the current password (re-authentication).
export const POST = safe("admin.recovery.regenerate", async (req: Request) => {
  const g = guard(req); if (!g.ok) return g.res;
  const rl = limited(req, "recovery", 5, 15 * 60_000); if (rl) return rl;
  const p = await readJson(req, recoverySchema, 1024); if (!p.ok) return p.res;
  const u = getDb().prepare("SELECT password_hash FROM users WHERE id = ?").get(g.ctx.user.id) as { password_hash: string };
  if (!(await verifyPassword(u.password_hash, p.data.password))) { audit(req, g.ctx.user, "auth.recovery_regen_failed", { outcome: "failure" }); return fail(403, "Password is incorrect"); }
  const codes = generateRecoveryCodes(g.ctx.user.id);
  audit(req, g.ctx.user, "auth.recovery_regenerated");
  return json({ recoveryCodes: codes, remaining: codes.length });
});
