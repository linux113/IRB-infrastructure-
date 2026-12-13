import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { listNews, listProjects } from "@/lib/repo";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.siteUrl;
  const pages = ["", "/about", "/projects", "/map", "/investors", "/sustainability", "/media", "/careers", "/contact", "/legal/privacy", "/legal/terms", "/legal/disclaimer"].map((p) => ({ url: base + p }));
  return [...pages, ...listProjects().map((p) => ({ url: `${base}/projects/${p.slug}` })), ...listNews(100).map((n) => ({ url: `${base}/media/${n.slug}` }))];
}
