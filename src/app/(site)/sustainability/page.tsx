import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, HeartHandshake, ShieldCheck, Recycle } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import PillarIcon from "@/components/PillarIcon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { PILLARS } from "@/data/content";
import { listDocs } from "@/lib/repo";

export const metadata: Metadata = { title: "Sustainability", description: "Environmental responsibility, road safety, resource conservation, CSR and community development." };

const THEMES = [
  { icon: ShieldCheck, title: "Road safety", text: "Safe-by-design geometry, signage, crash barriers, patrol and ambulance services and driver awareness programmes on operating corridors." },
  { icon: Recycle, title: "Resource conservation", text: "Reuse of excavated material, responsible aggregate sourcing, recycled materials where specifications permit and efficient energy use at plazas and camps." },
  { icon: HeartHandshake, title: "CSR & community", text: "Partnering with local communities on health, education, skilling and livelihood programmes near project corridors." },
];

export default function Sustainability() {
  const reports = listDocs().filter((d) => d.category === "Sustainability Report");
  return (
    <>
      <PageHero title="Sustainability" headline="Building a Greener Tomorrow" image="/images/sustainability.jpg" text="We are committed to sustainable development through eco-friendly practices, resource conservation and community development.">
        <Link href="#pillars" className="btn btn-primary">Our Initiatives <ArrowRight size={16} /></Link>
      </PageHero>
      <section id="pillars" className="section pt-4"><div className="container-x">
        <SectionHeading eyebrow="Environmental responsibility" title="Four pillars of sustainable infrastructure" />
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => <Reveal as="li" key={p.title} delay={i * 0.07}><div className="glass glow-border group h-full rounded-2xl p-6 transition hover:-translate-y-1"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-400/10 text-emerald-300 transition group-hover:bg-emerald-400/20"><PillarIcon name={p.icon} /></span><h3 className="mt-4 font-heading text-lg font-bold">{p.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p></div></Reveal>)}
        </ul>
      </div></section>
      <section className="section pt-0"><div className="container-x grid gap-5 md:grid-cols-3">
        {THEMES.map((t, i) => <Reveal key={t.title} delay={i * 0.07}><article className="glass h-full rounded-2xl p-7"><t.icon className="text-accent" size={26} strokeWidth={1.6} /><h3 className="mt-4 font-heading text-xl font-bold">{t.title}</h3><p className="mt-2 leading-relaxed text-muted">{t.text}</p></article></Reveal>)}
      </div></section>
      <section className="section pt-0"><div className="container-x"><div className="glass glow-border rounded-[2rem] p-8 sm:p-12">
        <h2 className="font-heading text-3xl font-extrabold">Sustainability reports</h2>
        {reports.length ? <ul className="mt-6 space-y-3">{reports.map((d) => <li key={d.id}><a className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3 hover:border-accent" href={`/api/documents/${d.id}/download`} download>{d.title}<Download size={16} className="text-accent" /></a></li>)}</ul>
          : <p className="mt-3 text-muted">Sustainability reports will be published here as soon as they are released. Check the <Link href="/investors?tab=reports" className="text-accent underline">investor reports</Link> section for annual reports.</p>}
      </div></div></section>
    </>
  );
}
