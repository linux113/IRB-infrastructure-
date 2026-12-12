"use client";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import NewsCard from "./NewsCard";
import WatchJourney from "./JourneyModal";
import type { NewsItem } from "@/lib/repo";

const TABS = [
  { id: "latest", label: "Latest News" }, { id: "press", label: "Press Releases", cat: "Press Release" }, { id: "coverage", label: "Media Coverage", cat: "Media Coverage" },
  { id: "awards", label: "Awards", cat: "Award" }, { id: "gallery", label: "Gallery" }, { id: "videos", label: "Videos" },
] as const;
const GALLERY = [
  { src: "/images/project-hills.jpg", alt: "Expressway through forested hills" }, { src: "/images/project-plains.jpg", alt: "Elevated expressway over farmland" },
  { src: "/images/project-city.jpg", alt: "Urban ring road at dusk" }, { src: "/images/hero-aerial.jpg", alt: "Aerial view of a multi-level interchange" },
  { src: "/images/careers.jpg", alt: "Engineers on a highway site" }, { src: "/images/hq-building.jpg", alt: "Corporate headquarters" },
];

export default function MediaExplorer({ news }: { news: NewsItem[] }) {
  const [tab, setTab] = useState<string>("latest");
  const [q, setQ] = useState("");
  const cur = TABS.find((t) => t.id === tab)!;
  const list = useMemo(() => news.filter((n) => ("cat" in cur ? n.category === cur.cat : true) && (!q || (n.title + n.summary).toLowerCase().includes(q.toLowerCase()))), [news, cur, q]);
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div role="tablist" aria-label="Media sections" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-white/10">
          {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-white"}`}>{t.label}</button>)}
        </div>
        {tab !== "gallery" && tab !== "videos" && (
          <label className="relative block sm:w-64"><span className="sr-only">Search news</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder="Search news…" className="field !pl-9 !py-2.5" /></label>
        )}
      </div>
      <div className="mt-8" role="tabpanel">
        {tab === "gallery" ? (
          <><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{GALLERY.map((g) => <li key={g.src} className="glass glow-border group relative aspect-[4/3] overflow-hidden rounded-2xl"><Image src={g.src} alt={g.alt} fill sizes="(max-width:1024px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-110" /></li>)}</ul><p className="mt-4 text-xs text-muted">Illustrative imagery. Official photographs can be added by the media team.</p></>
        ) : tab === "videos" ? (
          <div className="glass glow-border relative isolate flex aspect-video max-w-3xl items-center justify-center overflow-hidden rounded-3xl"><Image src="/images/hero-aerial.jpg" alt="" fill sizes="48rem" className="-z-10 object-cover opacity-70" /><WatchJourney label="Watch Our Journey" /></div>
        ) : list.length ? (
          <div className="grid gap-4 lg:grid-cols-2">{list.map((n) => <NewsCard key={n.id} n={n} />)}</div>
        ) : (
          <div className="glass rounded-2xl p-10 text-center text-muted">Nothing found{q ? ` for “${q}”` : " in this section yet"}.</div>
        )}
      </div>
    </div>
  );
}
