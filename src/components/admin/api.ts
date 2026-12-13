"use client";
let csrf = "";
export const setCsrf = (t: string) => { csrf = t; };

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<{ ok: boolean; status: number; data: T & { error?: string; issues?: { path: string; message: string }[]; problems?: string[] } }> {
  const headers: Record<string, string> = {};
  if (csrf) headers["x-csrf-token"] = csrf;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers["content-type"] = "application/json"; body = JSON.stringify(opts.body); }
  const r = await fetch(path, { method: opts.method || (body ? "POST" : "GET"), headers, body, credentials: "same-origin" });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}
