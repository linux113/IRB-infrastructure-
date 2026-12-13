import type { z } from "zod";
import { getDb, now } from "./db";
import { guard, type SessionCtx } from "./auth";
import { audit } from "./audit";
import { fail, json, parseId, readJson, safe } from "./http";

interface Opts {
  table: "news" | "projects" | "jobs";
  label: string;
  cols: readonly string[];            // allowlisted writable columns
  create: z.ZodTypeAny;
  update: z.ZodTypeAny;
  order: string;
  /** Editors may only draft: they can neither publish nor touch published/verified rows. */
  adminOnlyFields: readonly string[];
}
type Row = Record<string, unknown>;
const bind = (v: unknown) => (typeof v === "boolean" ? Number(v) : v === undefined ? null : v);

function editorViolation(ctx: SessionCtx, data: Row, adminOnly: readonly string[], existing?: Row): boolean {
  if (ctx.user.role === "admin") return false;
  if (adminOnly.some((f) => data[f] === true)) return true;      // cannot publish / mark verified
  if (existing && (existing.published === 1)) return true;        // cannot modify live content
  return false;
}

export function crud(o: Opts) {
  const db = () => getDb();
  const GET = safe(`${o.label}.list`, async (req: Request) => {
    const g = guard(req, { roles: ["admin", "editor"] }); if (!g.ok) return g.res;
    return json({ items: db().prepare(`SELECT * FROM ${o.table} ORDER BY ${o.order}`).all() });
  });
  const POST = safe(`${o.label}.create`, async (req: Request) => {
    const g = guard(req, { roles: ["admin", "editor"] }); if (!g.ok) return g.res;
    const p = await readJson(req, o.create, 64 * 1024); if (!p.ok) return p.res;
    const d = p.data as Row;
    if (editorViolation(g.ctx, d, o.adminOnlyFields)) { audit(req, g.ctx.user, `${o.label}.publish_denied`, { outcome: "denied" }); return fail(403, "Only administrators can publish"); }
    const cols = Object.keys(d).filter((k) => o.cols.includes(k));
    try {
      const r = db().prepare(`INSERT INTO ${o.table} (${[...cols, "created_by", "updated_at"].join(",")}) VALUES (${[...cols, "created_by", "updated_at"].map(() => "?").join(",")})`)
        .run(...cols.map((c) => bind(d[c])), g.ctx.user.id, now());
      audit(req, g.ctx.user, `${o.label}.create`, { target: String(r.lastInsertRowid) });
      return json({ id: Number(r.lastInsertRowid) }, 201);
    } catch (e) {
      if (e instanceof Error && /UNIQUE/.test(e.message)) return fail(409, "Slug already exists");
      throw e;
    }
  });
  const PATCH = safe(`${o.label}.update`, async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const g = guard(req, { roles: ["admin", "editor"] }); if (!g.ok) return g.res;
    const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
    const existing = db().prepare(`SELECT * FROM ${o.table} WHERE id = ?`).get(id) as Row | undefined;
    if (!existing) return fail(404, "Not found");
    const p = await readJson(req, o.update, 64 * 1024); if (!p.ok) return p.res;
    const d = p.data as Row;
    if (editorViolation(g.ctx, d, o.adminOnlyFields, existing)) { audit(req, g.ctx.user, `${o.label}.update_denied`, { outcome: "denied", target: String(id) }); return fail(403, "Forbidden"); }
    const cols = Object.keys(d).filter((k) => o.cols.includes(k));
    if (!cols.length) return fail(422, "Nothing to update");
    try {
      db().prepare(`UPDATE ${o.table} SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`).run(...cols.map((c) => bind(d[c])), now(), id);
    } catch (e) { if (e instanceof Error && /UNIQUE/.test(e.message)) return fail(409, "Slug already exists"); throw e; }
    audit(req, g.ctx.user, `${o.label}.update`, { target: String(id), detail: { fields: cols } });
    return json({ ok: true });
  });
  const DELETE = safe(`${o.label}.delete`, async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
    const id = parseId((await ctx.params).id); if (!id) return fail(404, "Not found");
    const r = db().prepare(`DELETE FROM ${o.table} WHERE id = ?`).run(id);
    if (!r.changes) return fail(404, "Not found");
    audit(req, g.ctx.user, `${o.label}.delete`, { target: String(id) });
    return json({ ok: true });
  });
  return { GET, POST, PATCH, DELETE };
}
