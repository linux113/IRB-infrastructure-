import { getDb } from "@/lib/db";
import { guard } from "@/lib/auth";
import { json, safe } from "@/lib/http";

export const GET = safe("admin.audit", async (req: Request) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  return json({ items: getDb().prepare("SELECT id,ts,actor_email,action,target,outcome,detail FROM audit_log ORDER BY id DESC LIMIT 300").all() });
});
