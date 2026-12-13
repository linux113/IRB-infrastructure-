import type Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { env } from "./env";
import { PROJECT_SEED, NEWS_SEED, DOC_SEED } from "@/data/seed";

/** Minimal, valid single-page PDF used for clearly-labelled SAMPLE documents. */
export function samplePdf(title: string): Buffer {
  const text = `(SAMPLE PLACEHOLDER - ${title.replace(/[()\\]/g, "")} - not an official IRB document) Tj`;
  const stream = `BT /F1 12 Tf 40 760 Td ${text} ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

export function seedPublicContent(db: Database.Database) {
  const t = Math.floor(Date.now() / 1000);
  const hasProjects = (db.prepare("SELECT COUNT(*) c FROM projects").get() as { c: number }).c > 0;
  if (!hasProjects) {
    const ins = db.prepare(`INSERT INTO projects (slug,name,state,mode,status,summary,description,length_km,lat,lng,start_lat,start_lng,end_lat,end_lng,image,verified,published,sort,updated_at)
      VALUES (@slug,@name,@state,@mode,@status,@summary,@description,@length_km,@lat,@lng,@start_lat,@start_lng,@end_lat,@end_lng,@image,0,1,@sort,@t)`);
    db.transaction(() => PROJECT_SEED.forEach((p, i) => ins.run({ ...p, length_km: p.length_km ?? null, sort: i, t })))();
  }
  const hasNews = (db.prepare("SELECT COUNT(*) c FROM news").get() as { c: number }).c > 0;
  if (!hasNews) {
    const ins = db.prepare(`INSERT INTO news (slug,title,category,summary,body,image,published_at,published,is_sample,updated_at) VALUES (@slug,@title,@category,@summary,@body,@image,@published_at,1,1,@t)`);
    db.transaction(() => NEWS_SEED.forEach((n) => ins.run({ ...n, t })))();
  }
  const hasDocs = (db.prepare("SELECT COUNT(*) c FROM documents").get() as { c: number }).c > 0;
  if (!hasDocs) {
    fs.mkdirSync(env.uploadDir, { recursive: true, mode: 0o700 });
    const ins = db.prepare(`INSERT INTO documents (title,category,period,file_key,original_name,mime,size,sha256,published,is_sample,created_at) VALUES (?,?,?,?,?,?,?,?,1,1,?)`);
    for (const d of DOC_SEED) {
      const buf = samplePdf(d.title);
      const key = crypto.randomBytes(24).toString("hex") + ".pdf";
      fs.writeFileSync(path.join(env.uploadDir, key), buf, { mode: 0o600 });
      ins.run(d.title, d.category, d.period, key, d.original_name, "application/pdf", buf.length, crypto.createHash("sha256").update(buf).digest("hex"), t);
    }
  }
}
