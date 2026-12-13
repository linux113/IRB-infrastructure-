import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import Hero3D from "./three/Hero3D";
import StatsBar from "./StatsBar";
import WatchJourney from "./JourneyModal";
import Reveal from "./ui/Reveal";

export default function HeroSection() {
  return (
    <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden pt-28" aria-labelledby="hero-title">
      <Hero3D />
      <div className="container-x relative z-10 flex flex-1 flex-col justify-center pb-10 pt-6">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <Reveal><h1 id="hero-title" className="font-heading text-[2.7rem] font-extrabold leading-[1.02] sm:text-7xl lg:text-[5.2rem]">Engineering<br /><span className="text-accent">India&apos;s</span> Tomorrow</h1></Reveal>
            <Reveal delay={0.12}><p className="mt-6 max-w-md text-lg leading-relaxed text-white/90 sm:text-xl">Building world-class infrastructure<br className="hidden sm:block" /> for a stronger, more connected India.</p></Reveal>
            <Reveal delay={0.22}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/projects" className="btn btn-primary">Explore Our Projects <ArrowRight size={16} /></Link>
                <Link href="/about" className="btn btn-ghost">Discover IRB <ArrowRight size={16} className="-rotate-45" /></Link>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.35} className="self-start lg:mr-24 lg:self-center"><WatchJourney /></Reveal>
        </div>
      </div>
      <div className="container-x relative z-10 pb-16"><StatsBar /></div>
      <a href="#overview" aria-label="Scroll to overview" className="float-y absolute bottom-3 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-white/40 bg-black/30 backdrop-blur"><ChevronDown size={18} /></a>
    </section>
  );
}
