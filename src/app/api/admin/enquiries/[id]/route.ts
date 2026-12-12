import { getDb } from "@/lib/db";
import { guard } from "@/lib/auth";
import { fail, json, parseId, readJson, safe } from "@/lib/http";
import { enquiryUpdate } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = safe("admin.enquiries.update", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin", "editor"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
  const p = await readJson(req, enquiryUpdate, 512); if (!p.ok) return p.res;
  const r = getDb().prepare("UPDATE enquiries SET status = ? WHERE id = ?").run(p.data.status, id);
  if (!r.changes) return fail(404, "Not found");
  audit(req, g.ctx.user, "enquiries.update", { target: String(id), detail: { status: p.data.status } });
  return json({ ok: true });
});

export const DELETE = safe("admin.enquiries.delete", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
  const r = getDb().prepare("DELETE FROM enquiries WHERE id = ?").run(id);
  if (!r.changes) return fail(404, "Not found");
  audit(req, g.ctx.user, "enquiries.delete", { target: String(id) });
  return json({ ok: true });
});
