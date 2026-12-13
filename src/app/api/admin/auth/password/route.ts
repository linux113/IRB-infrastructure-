import { getDb, now } from "@/lib/db";
import { guard, destroyUserSessions } from "@/lib/auth";
import { fail, json, readJson, safe } from "@/lib/http";
import { changePasswordSchema } from "@/lib/validation";
import { hashPassword, passwordProblems, verifyPassword } from "@/lib/passwords";
import { audit } from "@/lib/audit";

export const POST = safe("admin.password", async (req: Request) => {
  const g = guard(req); if (!g.ok) return g.res;
  const p = await readJson(req, changePasswordSchema, 2048); if (!p.ok) return p.res;
  const db = getDb();
  const u = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(g.ctx.user.id) as { password_hash: string };
  if (!(await verifyPassword(u.password_hash, p.data.current))) { audit(req, g.ctx.user, "auth.password_change_failed", { outcome: "failure" }); return fail(403, "Current password is incorrect"); }
  const problems = passwordProblems(p.data.next, g.ctx.user.email);
  if (problems.length) return fail(422, "Password does not meet policy", { problems });
  db.prepare("UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?").run(await hashPassword(p.data.next), now(), g.ctx.user.id);
  destroyUserSessions(g.ctx.user.id, g.ctx.idHash);
  audit(req, g.ctx.user, "auth.password_changed");
  return json({ ok: true });
});
