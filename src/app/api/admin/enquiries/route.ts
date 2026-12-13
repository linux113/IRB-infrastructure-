import { getDb } from "@/lib/db";
import { guard } from "@/lib/auth";
import { json, safe } from "@/lib/http";
import { audit } from "@/lib/audit";

export const GET = safe("admin.enquiries.list", async (req: Request) => {
  const g = guard(req, { roles: ["admin", "editor"] }); if (!g.ok) return g.res;
  audit(req, g.ctx.user, "enquiries.list_viewed");
  return json({ items: getDb().prepare("SELECT id,type,name,email,phone,message,status,created_at FROM enquiries ORDER BY created_at DESC LIMIT 500").all() });
});
