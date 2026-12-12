import fs from "node:fs";
import { getDb } from "./db";
import { resolveKey } from "./uploads";
import { fail } from "./http";

export function documentResponse(id: number, publishedOnly: boolean): Response {
  const doc = getDb().prepare("SELECT file_key,original_name,mime,published FROM documents WHERE id = ?").get(id) as { file_key: string; original_name: string; mime: string; published: number } | undefined;
  if (!doc || (publishedOnly && !doc.published)) return fail(404, "Not found");
  const p = resolveKey(doc.file_key);
  if (!p || !fs.existsSync(p)) return fail(404, "Not found");
  const name = doc.original_name.replace(/[^A-Za-z0-9._-]/g, "_");
  return new Response(new Uint8Array(fs.readFileSync(p)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": publishedOnly ? "public, max-age=300" : "private, no-store",
    },
  });
}
