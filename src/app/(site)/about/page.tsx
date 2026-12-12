import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, Gem, Scale, Target, UserRound } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";

export const metadata: Metadata = { title: "About Us", description: "IRB Infrastructure Developers Limited — vision, mission, values, leadership and corporate governance." };

const MILESTONES = [
  { year: "1998", title: "Company incorporated", text: "IRB begins its journey in highway infrastructure development." },
  { year: "2008", title: "Public listing", text: "Equity shares listed on the BSE and NSE." },
  { year: "2017", title: "Infrastructure investment trust", text: "IRB InvIT Fund established to hold operating road assets." },
];
const COMMITTEES = ["Audit Committee", "Nomination & Remuneration Committee", "Stakeholders Relationship Committee", "Corporate Social Responsibility Committee", "Risk Management Committee"];

export default function About() {
  return (
    <>
      <PageHero accentTitle title="About IRB" headline="Building Infrastructure. Building Trust." image="/images/hq-building.jpg"
        text="IRB Infrastructure Developers Limited is one of India's leading integrated infrastructure companies, committed to creating world-class highway assets.">
        <Link href="#overview" className="btn btn-primary">Know More <ArrowRight size={16} /></Link>
      </PageHero>

      <section id="overview" className="section pt-8" aria-label="Vision, mission and values">
        <div className="container-x grid gap-5 md:grid-cols-3">
          {[[Eye, "Our Vision", "To build a better connected India."], [Target, "Our Mission", "To create long-term value for all stakeholders through world-class infrastructure."], [Gem, "Our Values", "Integrity, Excellence and Commitment in everything we build."]].map(([I, t, d], i) => {
            const Icon = I as typeof Eye; return (
              <Reveal key={t as string} delay={i * 0.08}><div className="glass glow-border h-full rounded-2xl p-7"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-accent/50 text-accent"><Icon size={22} strokeWidth={1.6} /></span><h2 className="mt-5 font-heading text-xl font-bold">{t as string}</h2><p className="mt-2 text-muted">{d as string}</p></div></Reveal>
            ); })}
        </div>
      </section>

      <section className="section pt-0">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div><SectionHeading eyebrow="Company overview" title="Connecting cities. Empowering communities." /><Reveal delay={0.1}><div className="mt-5 space-y-4 leading-relaxed text-muted"><p>IRB develops, builds, operates and maintains highways and expressways across India under the BOT, TOT and HAM models, with a focus on engineering quality, safety and long-term asset performance.</p><p>Our integrated approach — from design and construction to operations and maintenance — lets us deliver corridors that improve journey times, support regional economies and create lasting value for investors.</p></div></Reveal></div>
          <Reveal delay={0.1}><div className="glass glow-border relative aspect-[4/3] overflow-hidden rounded-3xl"><Image src="/images/project-plains.jpg" alt="Elevated expressway over farmland" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" /></div></Reveal>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="hist">
        <div className="container-x">
          <SectionHeading eyebrow="Company history" title="Milestones" id="hist" text="Key dates are shown for orientation and are pending confirmation by Corporate Communications." />
          <ol className="relative mt-12 space-y-8 border-l border-white/15 pl-8">
            {MILESTONES.map((m, i) => (
              <Reveal as="li" key={m.year} delay={i * 0.08} className="relative">
                <span className="absolute -left-[2.55rem] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent shadow-[0_0_0_6px_rgba(255,138,36,.18)]" />
                <p className="font-heading text-3xl font-extrabold text-accent">{m.year}</p><h3 className="mt-1 font-heading text-lg font-bold">{m.title}</h3><p className="mt-1 max-w-xl text-muted">{m.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="lead">
        <div className="container-x">
          <SectionHeading eyebrow="Leadership & management" title="The people behind the projects" id="lead" />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Reveal><article className="glass glow-border rounded-2xl p-6"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent/30 to-cyan/20"><UserRound size={28} /></span><h3 className="mt-4 font-heading text-lg font-bold">Virendra D. Mhaiskar</h3><p className="text-sm text-accent">Chairman &amp; Managing Director</p><p className="mt-2 text-sm text-muted">Founder-promoter of the company.</p></article></Reveal>
            <Reveal delay={0.08}><article className="glass rounded-2xl border-dashed p-6"><h3 className="font-heading text-lg font-bold">Board &amp; senior management</h3><p className="mt-2 text-sm text-muted">Profiles are published here once approved by the Company Secretary. Authorised editors can add them from the admin panel.</p></article></Reveal>
          </div>
        </div>
      </section>

      <section id="governance" className="section pt-0" aria-labelledby="gov">
        <div className="container-x">
          <div className="glass glow-border rounded-[2rem] p-8 sm:p-12">
            <div className="flex items-start gap-4"><Scale className="mt-1 shrink-0 text-accent" size={28} /><div><h2 id="gov" className="font-heading text-3xl font-extrabold">Corporate Governance</h2><p className="mt-3 max-w-2xl text-muted">Strong governance underpins investor confidence. The Board operates through statutory committees and publishes its policies, shareholding pattern and governance reports in the investor centre.</p></div></div>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{COMMITTEES.map((c) => <li key={c} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">{c}</li>)}</ul>
            <Link href="/investors?tab=governance" className="btn btn-primary mt-8">Governance documents <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
