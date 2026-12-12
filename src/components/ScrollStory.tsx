"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { MODELS } from "@/data/content";

interface Rep { slug: string; name: string; state: string; mode: string }

/** Scroll-triggered storytelling: on large, motion-friendly screens the section pins and cross-fades BOT → TOT → HAM. */
export default function ScrollStory({ projects }: { projects: Rep[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = root.current!; el.dataset.story = "pinned";
      const panels = gsap.utils.toArray<HTMLElement>(".story-panel", el);
      const bar = el.querySelector<HTMLElement>("[data-bar]");
      gsap.set(panels, { autoAlpha: 0 }); gsap.set(panels[0], { autoAlpha: 1 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top top+=64", end: () => `+=${panels.length * 70}%`, pin: true, scrub: 0.6, anticipatePin: 1 } });
      panels.forEach((p, i) => {
        if (i === 0) return;
        tl.to(panels[i - 1], { autoAlpha: 0, y: -40, duration: 0.5 }, i * 1).fromTo(p, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.6 }, i * 1 + 0.1);
        tl.fromTo(p.querySelector("[data-img]"), { scale: 1.15 }, { scale: 1, duration: 1 }, i * 1);
      });
      if (bar) tl.to(bar, { scaleX: 1, ease: "none", duration: panels.length - 1 }, 0);
      return () => { delete el.dataset.story; };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={root} className="relative lg:h-[calc(100svh-4rem)]">
      <div className="absolute inset-x-0 top-0 z-10 hidden h-1 bg-white/10 lg:block"><div data-bar className="h-full origin-left scale-x-0 bg-accent" /></div>
      <div className="grid gap-16 lg:block lg:h-full lg:gap-0">
        {MODELS.map((m) => {
          const reps = projects.filter((p) => p.mode === m.mode).slice(0, 3);
          return (
            <article key={m.mode} className="story-panel container-x grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="eyebrow">Business model</p>
                <h3 className="mt-3 font-heading text-6xl font-extrabold text-white sm:text-8xl">{m.mode}</h3>
                <p className="mt-2 font-heading text-xl font-semibold text-cyan">{m.name}</p>
                <p className="mt-5 max-w-lg leading-relaxed text-muted">{m.text}</p>
                {reps.length > 0 && (
                  <ul className="mt-6 space-y-2 text-sm">
                    {reps.map((p) => <li key={p.slug}><Link href={`/projects/${p.slug}`} className="group inline-flex items-center gap-2 text-white/90 hover:text-accent"><span className="h-1.5 w-1.5 rounded-full bg-accent" />{p.name} <span className="text-muted">· {p.state}</span><ArrowRight size={14} className="opacity-0 transition group-hover:opacity-100" /></Link></li>)}
                  </ul>
                )}
                <Link href={`/projects?mode=${m.mode}`} className="btn btn-ghost mt-7">View {m.mode} projects <ArrowRight size={15} /></Link>
              </div>
              <div className="glass glow-border relative aspect-[4/3] overflow-hidden rounded-3xl">
                <Image data-img src={m.image} alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/80 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-black">{m.mode}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
