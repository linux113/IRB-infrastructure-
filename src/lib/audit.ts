import { getDb, now } from "./db";
import { ipHash } from "./http";
import { log } from "./logger";

export interface Actor { id: number | null; email: string | null }

export function audit(req: Request | null, actor: Actor | null, action: string, opts: { target?: string; outcome?: "success" | "failure" | "denied"; detail?: Record<string, unknown> } = {}) {
  const outcome = opts.outcome || "success";
  const detail = opts.detail ? JSON.stringify(opts.detail).slice(0, 1000) : null;
  try {
    getDb().prepare("INSERT INTO audit_log (ts,actor_id,actor_email,action,target,ip_hash,outcome,detail) VALUES (?,?,?,?,?,?,?,?)")
      .run(now(), actor?.id ?? null, actor?.email ?? null, action, opts.target ?? null, req ? ipHash(req) : null, outcome, detail);
  } catch (e) { log("error", "audit_write_failed", { message: e instanceof Error ? e.message : "?" }); }
  log("security", action, { actor: actor?.id ?? null, target: opts.target, outcome });
}
