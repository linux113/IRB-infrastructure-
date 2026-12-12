// Initialises the database schema and loads the clearly-flagged sample content (idempotent).
// Seeded rows carry is_sample=1 / verified=0 and are never presented as verified facts.
import { getDb } from "../src/lib/db";

const db = getDb(); // schema creation + first-run seeding happen inside getDb()
for (const t of ["projects", "news", "documents", "jobs", "users"]) {
  const { c } = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get() as { c: number };
  console.log(`${t}: ${c} row(s)`);
}
console.log("Database ready. Create an administrator with: ADMIN_EMAIL=you@example.com npm run admin:create");
