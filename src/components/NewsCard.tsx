import Image from "next/image";
import Link from "next/link";
import type { NewsItem } from "@/lib/repo";
import { fmtDate } from "@/lib/format";

export default function NewsCard({ n }: { n: NewsItem }) {
  return (
    <Link href={`/media/${n.slug}`} id={n.slug} className="group glass glow-border flex gap-4 rounded-2xl p-3 transition hover:-translate-y-1 hover:bg-white/[0.07]">
      <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl"><Image src={n.image} alt="" fill sizes="128px" className="object-cover transition duration-500 group-hover:scale-110" /></div>
      <div className="min-w-0 py-1">
        <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-accent">{n.category}{n.is_sample ? <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-muted">Sample</span> : null}</p>
        <h3 className="mt-1 line-clamp-2 font-heading text-base font-bold leading-snug group-hover:text-accent">{n.title}</h3>
        <p className="mt-1.5 text-xs text-muted">{fmtDate(n.published_at)}</p>
      </div>
    </Link>
  );
}
