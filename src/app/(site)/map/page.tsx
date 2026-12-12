import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import IndiaMap from "@/components/IndiaMap";
import Reveal from "@/components/ui/Reveal";
import CountUp from "@/components/ui/CountUp";
import { listProjects } from "@/lib/repo";

export const metadata: Metadata = { title: "Our Presence Across India", description: "Interactive map of IRB highway projects across India." };

export default async function MapPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const { project } = await searchParams;
  const projects = listProjects();
  return (
    <section className="pt-32 pb-16 sm:pt-40">
      <div className="container-x grid items-start gap-10 lg:grid-cols-[380px_1fr]">
        <div className="lg:sticky lg:top-32">
          <Reveal>
            <h1 className="font-heading text-4xl font-extrabold leading-tight sm:text-5xl"><span className="text-accent">Our Presence</span><br />Across India</h1>
            <p className="mt-5 max-w-sm leading-relaxed text-muted">A nationwide network of highways, connecting people and progress.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <dl className="mt-8 grid grid-cols-2 gap-4">
              <div className="glass rounded-2xl p-5"><dd className="font-heading text-4xl font-extrabold text-accent"><CountUp value={13} /></dd><dt className="mt-1 text-sm text-muted">States</dt></div>
              <div className="glass rounded-2xl p-5"><dd className="font-heading text-4xl font-extrabold text-accent"><CountUp value={28} suffix="+" /></dd><dt className="mt-1 text-sm text-muted">Projects</dt></div>
            </dl>
            <p className="mt-3 text-xs text-muted">Company-reported totals. {projects.length} projects are shown on the map from records pending company verification.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/projects" className="btn btn-primary">Explore Projects <ArrowRight size={16} /></Link></div>
          </Reveal>
        </div>
        <Reveal delay={0.1}><IndiaMap projects={projects} initialSlug={project} /></Reveal>
      </div>
    </section>
  );
}
