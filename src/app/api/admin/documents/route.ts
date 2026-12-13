import { getDb, now } from "@/lib/db";
import { guard } from "@/lib/auth";
import { fail, json, safe } from "@/lib/http";
import { DOC_CATEGORIES } from "@/lib/validation";
import { MAX_UPLOAD_BYTES, safeDisplayName, sniffPdf, storeFile } from "@/lib/uploads";
import { audit } from "@/lib/audit";

const DOC_FIELDS = "id,title,category,period,original_name,mime,size,sha256,published,is_sample,created_at";

export const GET = safe("admin.documents.list", async (req: Request) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  return json({ items: getDb().prepare(`SELECT ${DOC_FIELDS} FROM documents ORDER BY created_at DESC, id DESC`).all() });
});

export const POST = safe("admin.documents.upload", async (req: Request) => {
  const g = guard(req, { roles: ["admin"] }); if (!g.ok) return g.res;
  if (!(req.headers.get("content-type") || "").toLowerCase().startsWith("multipart/form-data")) return fail(415, "Expected multipart/form-data");
  if (Number(req.headers.get("content-length") || "0") > MAX_UPLOAD_BYTES + 64 * 1024) return fail(413, "File too large");
  const form = await req.formData();
  const file = form.get("file");
  const title = String(form.get("title") || "").trim();
  const category = String(form.get("category") || "");
  const period = String(form.get("period") || "").trim().slice(0, 40);
  if (!(file instanceof File)) return fail(422, "File is required");
  if (title.length < 3 || title.length > 200 || /[\r\n]/.test(title)) return fail(422, "Invalid title");
  if (!(DOC_CATEGORIES as readonly string[]).includes(category)) return fail(422, "Invalid category");
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return fail(413, "File must be between 1 byte and 8 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!sniffPdf(buf)) { audit(req, g.ctx.user, "documents.upload_rejected", { outcome: "denied", detail: { declared: file.type.slice(0, 60), size: file.size } }); return fail(415, "Only valid PDF files without active content are accepted"); }
  const { key, sha256 } = storeFile(buf);
  const r = getDb().prepare("INSERT INTO documents (title,category,period,file_key,original_name,mime,size,sha256,published,uploaded_by,created_at) VALUES (?,?,?,?,?,?,?,?,0,?,?)")
    .run(title, category, period, key, safeDisplayName(file.name), "application/pdf", buf.length, sha256, g.ctx.user.id, now());
  audit(req, g.ctx.user, "documents.upload", { target: String(r.lastInsertRowid), detail: { size: buf.length, sha256 } });
  return json({ id: Number(r.lastInsertRowid) }, 201);
});

