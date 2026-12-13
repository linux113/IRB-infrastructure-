import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { fmtDate, getNews } from "@/lib/repo";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = getNews((await params).slug);
  return n ? { title: n.title, description: n.summary } : { title: "Not found" };
}

export default async function NewsPage({ params }: Props) {
  const n = getNews((await params).slug);
  if (!n) notFound();
  return (
    <article className="container-x max-w-3xl pt-32 pb-20 sm:pt-40">
      <Link href="/media" className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"><ArrowLeft size={15} /> All news</Link>
      <p className="eyebrow mt-6">{n.category} · {fmtDate(n.published_at)}</p>
      <h1 className="mt-3 font-heading text-3xl font-extrabold sm:text-5xl">{n.title}</h1>
      <div className="glass relative mt-8 aspect-video overflow-hidden rounded-3xl"><Image src={n.image} alt="" fill priority sizes="48rem" className="object-cover" /></div>
      {n.is_sample ? <p className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">This is sample content shown for layout purposes — not an official announcement.</p> : null}
      <p className="mt-6 text-lg text-white/90">{n.summary}</p>
      {/* Body is stored as plain text and rendered as text nodes (never as HTML). */}
      {n.body.split(/\n{2,}/).filter(Boolean).map((para, i) => <p key={i} className="mt-4 leading-relaxed text-muted">{para}</p>)}
    </article>
  );
}
