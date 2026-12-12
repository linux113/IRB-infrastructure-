import { getDb } from "@/lib/db";
import { guard } from "@/lib/auth";
import { fail, json, parseId, readJson, safe } from "@/lib/http";
import { docUpdate } from "@/lib/validation";
import { removeFile } from "@/lib/uploads";
import { audit } from "@/lib/audit";

export const PATCH = safe("admin.documents.update", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
  const p = await readJson(req, docUpdate, 4096); if (!p.ok) return p.res;
  const d = p.data;
  const sets: string[] = []; const vals: (string | number)[] = [];
  if (d.title !== undefined) { sets.push("title = ?"); vals.push(d.title); }
  if (d.period !== undefined) { sets.push("period = ?"); vals.push(d.period); }
  if (d.published !== undefined) { sets.push("published = ?"); vals.push(d.published ? 1 : 0); }
  if (!sets.length) return fail(422, "Nothing to update");
  const r = getDb().prepare(`UPDATE documents SET ${sets.join(", ")} WHERE id = ?`).run(...vals, id);
  if (!r.changes) return fail(404, "Not found");
  audit(req, g.ctx.user, "documents.update", { target: String(id), detail: { fields: Object.keys(d) } });
  return json({ ok: true });
});

export const DELETE = safe("admin.documents.delete", async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
  const db = getDb();
  const row = db.prepare("SELECT file_key FROM documents WHERE id = ?").get(id) as { file_key: string } | undefined;
  if (!row) return fail(404, "Not found");
  db.prepare("DELETE FROM documents WHERE id = ?").run(id);
  removeFile(row.file_key);
  audit(req, g.ctx.user, "documents.delete", { target: String(id) });
  return json({ ok: true });
});
