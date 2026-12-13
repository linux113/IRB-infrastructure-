import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, Gem, Target } from "lucide-react";
import HeroSection from "@/components/HeroSection";
import ProjectCard from "@/components/ProjectCard";
import ScrollStory from "@/components/ScrollStory";
import NewsCard from "@/components/NewsCard";
import PillarIcon from "@/components/PillarIcon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { listNews, listProjects } from "@/lib/repo";
import { PILLARS } from "@/data/content";
import { SITE } from "@/lib/site";

export default function Home() {
  const projects = listProjects();
  const news = listNews(3);
  return (
    <>
      <HeroSection />

      <section id="overview" className="section" aria-labelledby="overview-title">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="About IRB" title="Building Infrastructure. Building Trust." id="overview-title" />
            <Reveal delay={0.1}><p className="mt-5 max-w-xl leading-relaxed text-muted">IRB Infrastructure Developers Limited is one of India&apos;s leading integrated infrastructure companies, committed to creating world-class highway assets that connect cities, power commerce and serve communities.</p></Reveal>
            <Reveal delay={0.2}>
              <ul className="mt-8 grid gap-4 sm:grid-cols-3">
                {[[Eye, "Our Vision", "To build a better connected India"], [Target, "Our Mission", "To create long-term value for stakeholders"], [Gem, "Our Values", "Integrity, Excellence, Commitment"]].map(([I, t, d]) => {
                  const Icon = I as typeof Eye; return (
                    <li key={t as string} className="glass rounded-2xl p-4"><Icon className="text-accent" size={22} strokeWidth={1.6} /><h3 className="mt-3 font-heading text-sm font-bold">{t as string}</h3><p className="mt-1 text-xs leading-relaxed text-muted">{d as string}</p></li>
                  ); })}
              </ul>
            </Reveal>
            <Reveal delay={0.3}><Link href="/about" className="btn btn-primary mt-8">Know More <ArrowRight size={16} /></Link></Reveal>
          </div>
          <Reveal delay={0.15}>
            <div className="glass glow-border relative aspect-[4/3] overflow-hidden rounded-3xl">
              <Image src="/images/hq-building.jpg" alt="Modern glass corporate headquarters at dusk" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/60 to-transparent" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="proj-title">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Our Projects" title="Driving Progress Across India" id="proj-title" />
            <Reveal><Link href="/projects" className="btn btn-ghost">View All Projects <ArrowRight size={16} /></Link></Reveal>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((p, i) => <Reveal key={p.slug} delay={i * 0.08}><ProjectCard p={p} /></Reveal>)}
          </div>
        </div>
      </section>

      <section className="section pb-0" aria-labelledby="models-title">
        <div className="container-x"><SectionHeading eyebrow="Business models" title="Three ways we build India's roads" id="models-title" text="Scroll to explore how BOT, TOT and HAM concessions work." /></div>
        <div className="mt-10"><ScrollStory projects={projects.map(({ slug, name, state, mode }) => ({ slug, name, state, mode }))} /></div>
      </section>

      <section className="section" aria-labelledby="sust-title">
        <div className="container-x">
          <div className="glass glow-border relative isolate overflow-hidden rounded-[2rem]">
            <Image src="/images/sustainability.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071426] via-[#071426]/75 to-[#071426]/10" />
            <div className="p-8 sm:p-14">
              <Reveal><p className="eyebrow">Sustainability</p><h2 id="sust-title" className="mt-3 max-w-lg font-heading text-3xl font-extrabold sm:text-5xl">For a Greener Tomorrow</h2><p className="mt-4 max-w-md text-white/85">We are committed to sustainable development through eco-friendly practices, resource conservation and community development.</p><Link href="/sustainability" className="btn btn-primary mt-7">Our Initiatives <ArrowRight size={16} /></Link></Reveal>
              <ul className="mt-12 grid grid-cols-2 gap-4 sm:max-w-2xl sm:grid-cols-4">
                {PILLARS.map((p) => <li key={p.title} className="text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/50 bg-black/25 text-accent backdrop-blur"><PillarIcon name={p.icon} /></span><p className="mt-2 text-xs font-medium">{p.title}</p></li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="news-title">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4"><SectionHeading eyebrow="Media & News" title="Stay Connected" id="news-title" /><Reveal><Link href="/media" className="btn btn-ghost">View All News <ArrowRight size={16} /></Link></Reveal></div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">{news.map((n, i) => <Reveal key={n.id} delay={i * 0.08}><NewsCard n={n} /></Reveal>)}</div>
        </div>
      </section>

      <section className="section pt-0" aria-labelledby="inv-title">
        <div className="container-x">
          <Reveal>
            <div className="glass glow-border grid items-center gap-8 rounded-[2rem] p-8 sm:p-12 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <p className="eyebrow">Investor Relations</p>
                <h2 id="inv-title" className="mt-3 font-heading text-3xl font-extrabold sm:text-5xl">Creating Long-Term Value</h2>
                <p className="mt-4 max-w-lg text-muted">Annual reports, quarterly results, investor presentations and corporate announcements — in one place.</p>
                <div className="mt-7 flex flex-wrap gap-3"><Link href="/investors" className="btn btn-primary">Investor Centre <ArrowRight size={16} /></Link><Link href="/contact?type=investor" className="btn btn-ghost">Investor Enquiries</Link></div>
              </div>
              <dl className="grid grid-cols-2 gap-4 text-center">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><dt className="text-xs text-muted">NSE symbol</dt><dd className="mt-1 font-heading text-3xl font-extrabold text-accent">{SITE.nse}</dd></div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><dt className="text-xs text-muted">BSE scrip code</dt><dd className="mt-1 font-heading text-3xl font-extrabold text-cyan">{SITE.bse}</dd></div>
              </dl>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
