import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import ProjectModelLoader from "@/components/ProjectModelLoader";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/ui/Reveal";
import { getProject, listProjects } from "@/lib/repo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: p.name, description: p.summary } : { title: "Project not found" };
}

export default async function ProjectPage({ params }: Props) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const related = listProjects().filter((x) => x.slug !== p.slug && (x.mode === p.mode || x.state === p.state)).slice(0, 3);
  const facts: [string, string][] = [["Model", p.mode], ["State", p.state], ["Status", p.status], ["Length", p.length_km ? `≈ ${p.length_km} km` : "To be confirmed"]];
  return (
    <>
      <header className="relative isolate overflow-hidden pt-32 pb-14 sm:pt-40">
        <Image src={p.image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-50" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071426] via-[#071426]/70 to-[#071426]/30" />
        <div className="container-x">
          <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"><ArrowLeft size={15} /> All projects</Link>
          <Reveal><h1 className="mt-4 max-w-3xl font-heading text-4xl font-extrabold sm:text-6xl">{p.name}</h1><p className="mt-4 flex items-center gap-2 text-lg text-white/85"><MapPin size={18} className="text-accent" /> {p.state}</p></Reveal>
        </div>
      </header>
      <section className="section pt-6">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <dl className="grid grid-cols-2 gap-3">{facts.map(([k, v]) => <div key={k} className="glass rounded-2xl p-4"><dt className="text-xs uppercase tracking-wide text-muted">{k}</dt><dd className="mt-1 font-heading text-lg font-bold">{v}</dd></div>)}</dl>
            <h2 className="mt-10 font-heading text-2xl font-bold">Overview</h2>
            <p className="mt-3 leading-relaxed text-muted">{p.summary}</p>
            {p.description && <p className="mt-3 leading-relaxed text-muted">{p.description}</p>}
            {!p.verified && <p className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">Indicative information — this record is pending verification by the company. Location shown is approximate.</p>}
            <div className="mt-8 flex flex-wrap gap-3"><Link href={`/map?project=${p.slug}`} className="btn btn-primary">View on map <ArrowRight size={16} /></Link><Link href="/contact?type=business" className="btn btn-ghost">Business enquiry</Link></div>
          </div>
          <Reveal><ProjectModelLoader mode={p.mode} /></Reveal>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section pt-0"><div className="container-x"><h2 className="font-heading text-2xl font-bold">Related projects</h2><div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <ProjectCard key={r.slug} p={r} />)}</div></div></section>
      )}
    </>
  );
}
