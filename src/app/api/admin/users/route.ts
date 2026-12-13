import { getDb, now } from "@/lib/db";
import { guard } from "@/lib/auth";
import { fail, json, readJson, safe } from "@/lib/http";
import { userCreate } from "@/lib/validation";
import { hashPassword, passwordProblems } from "@/lib/passwords";
import { audit } from "@/lib/audit";

export const GET = safe("admin.users.list", async (req: Request) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  return json({ items: getDb().prepare("SELECT id,email,role,mfa_enabled,disabled,created_at FROM users ORDER BY id").all() });
});

export const POST = safe("admin.users.create", async (req: Request) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const p = await readJson(req, userCreate, 2048); if (!p.ok) return p.res;
  const problems = passwordProblems(p.data.password, p.data.email);
  if (problems.length) return fail(422, "Password does not meet policy", { problems });
  try {
    const t = now();
    const r = getDb().prepare("INSERT INTO users (email,password_hash,role,created_at,password_changed_at) VALUES (?,?,?,?,?)")
      .run(p.data.email, await hashPassword(p.data.password), p.data.role, t, t);
    audit(req, g.ctx.user, "users.create", { target: String(r.lastInsertRowid), detail: { role: p.data.role } });
    return json({ id: Number(r.lastInsertRowid) }, 201);
  } catch (e) { if (e instanceof Error && /UNIQUE/.test(e.message)) return fail(409, "User already exists"); throw e; }
});
