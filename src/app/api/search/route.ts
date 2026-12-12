import { getDb } from "@/lib/db";
import { fail, json, limited, safe } from "@/lib/http";
import { searchSchema } from "@/lib/validation";
import { PAGES } from "@/lib/site";

const esc = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export const GET = safe("search", async (req: Request) => {
  const rl = limited(req, "search", 60, 60_000); if (rl) return rl;
  const q = searchSchema.safeParse(new URL(req.url).searchParams.get("q") ?? "");
  if (!q.success) return fail(422, "Query must be 2-60 characters");
  const like = `%${esc(q.data)}%`;
  const db = getDb();
  const projects = db.prepare("SELECT slug,name,state,mode FROM projects WHERE published=1 AND (name LIKE ? ESCAPE '\\' OR state LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\') LIMIT 6").all(like, like, like) as { slug: string; name: string; state: string; mode: string }[];
  const news = db.prepare("SELECT slug,title,category FROM news WHERE published=1 AND (title LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\') ORDER BY published_at DESC LIMIT 5").all(like, like) as { slug: string; title: string; category: string }[];
  const lc = q.data.toLowerCase();
  const pages = PAGES.filter((p) => p.label.toLowerCase().includes(lc) || p.keywords.includes(lc)).slice(0, 5);
  return json({
    results: [
      ...pages.map((p) => ({ type: "Page", title: p.label, href: p.href })),
      ...projects.map((p) => ({ type: "Project", title: p.name, href: `/projects/${p.slug}`, meta: `${p.state} · ${p.mode}` })),
      ...news.map((n) => ({ type: n.category, title: n.title, href: `/media/${n.slug}` })),
    ],
  });
});
