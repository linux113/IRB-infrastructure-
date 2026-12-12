import { getDb } from "@/lib/db";
import { guard, destroyUserSessions } from "@/lib/auth";
import { fail, json, parseId, readJson, safe } from "@/lib/http";
import { userUpdate } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = safe("admin.users.update", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
  const p = await readJson(req, userUpdate, 512); if (!p.ok) return p.res;
  const db = getDb();
  const target = db.prepare("SELECT id,role,disabled FROM users WHERE id = ?").get(id) as { id: number; role: string; disabled: number } | undefined;
  if (!target) return fail(404, "Not found");
  // Prevent self-lockout / removing the last active administrator.
  const demoting = (p.data.role && p.data.role !== "admin" && target.role === "admin") || p.data.disabled === true;
  if (demoting && target.role === "admin") {
    const admins = (db.prepare("SELECT COUNT(*) c FROM users WHERE role='admin' AND disabled=0").get() as { c: number }).c;
    if (admins <= 1) return fail(409, "Cannot remove the last active administrator");
  }
  if (id === g.ctx.user.id && (p.data.role || p.data.disabled)) return fail(409, "You cannot change your own role or status");
  if (p.data.role) db.prepare("UPDATE users SET role = ? WHERE id = ?").run(p.data.role, id);
  if (p.data.disabled !== undefined) db.prepare("UPDATE users SET disabled = ? WHERE id = ?").run(p.data.disabled ? 1 : 0, id);
  destroyUserSessions(id); // privilege/state change invalidates all of the user's sessions
  audit(req, g.ctx.user, "users.update", { target: String(id), detail: p.data });
  return json({ ok: true });
});
