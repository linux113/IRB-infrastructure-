"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";

const SLIDES = [
  { image: "/images/hero-aerial.jpg", kicker: "Our story", title: "Engineering India's Tomorrow", text: "Building world-class highway infrastructure for a stronger, more connected India." },
  { image: "/images/project-plains.jpg", kicker: "Scale", title: "28+ highway assets across 13 states", text: "A nationwide network connecting people, industry and opportunity." },
  { image: "/images/project-city.jpg", kicker: "Impact", title: "1.5M+ vehicles every day", text: "Safe, efficient corridors that keep communities and commerce moving." },
  { image: "/images/sustainability.jpg", kicker: "Responsibility", title: "Building a greener tomorrow", text: "Sustainable practices and community development at the heart of every project." },
];

/** In-page "journey" reel. The official corporate film is not bundled; swap SLIDES for a hosted video when supplied. */
export function JourneyModal({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prev = useRef<Element | null>(null);

  useEffect(() => {
    prev.current = document.activeElement; closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "Tab") { e.preventDefault(); closeRef.current?.focus(); } };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", k); (prev.current as HTMLElement | null)?.focus?.(); };
  }, [onClose]);
  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 4500);
    return () => clearInterval(t);
  }, [playing]);

  const s = SLIDES[i];
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Our journey" className="glass glow-border relative aspect-video w-full max-w-4xl overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
        {SLIDES.map((sl, n) => (
          <Image key={sl.image} src={sl.image} alt="" fill sizes="(max-width: 1024px) 100vw, 56rem" className={`object-cover transition-all duration-[1400ms] ${n === i ? "scale-100 opacity-100" : "scale-110 opacity-0"}`} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10" aria-live="polite">
          <p className="eyebrow">{s.kicker}</p>
          <h2 className="mt-2 max-w-xl font-heading text-2xl font-extrabold sm:text-4xl">{s.title}</h2>
          <p className="mt-2 max-w-lg text-sm text-white/80 sm:text-base">{s.text}</p>
          <div className="mt-5 flex items-center gap-3">
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 hover:border-accent hover:text-accent">{playing ? <Pause size={14} /> : <Play size={14} />}</button>
            <div className="flex flex-1 gap-2">{SLIDES.map((_, n) => <button key={n} type="button" aria-label={`Go to slide ${n + 1}`} onClick={() => setI(n)} className="h-1.5 flex-1 overflow-hidden rounded bg-white/20"><span className={`block h-full bg-accent transition-all ${n < i ? "w-full" : n === i ? "w-full" : "w-0"} ${n === i ? "" : "opacity-60"}`} /></button>)}</div>
          </div>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 hover:bg-accent hover:text-black"><X size={18} /></button>
      </div>
    </div>
  );
}

export default function WatchJourney({ variant = "circle", label = "Watch Our Journey" }: { variant?: "circle" | "button"; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "circle" ? (
        <button type="button" onClick={() => setOpen(true)} className="group flex flex-col items-center gap-2 text-sm font-medium" aria-haspopup="dialog">
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border border-white/70 bg-black/20 backdrop-blur transition group-hover:scale-110 group-hover:border-accent group-hover:bg-accent/20"><Play size={28} className="ml-1 fill-white" /></span>
          {label}
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-primary" aria-haspopup="dialog"><Play size={15} className="fill-current" /> {label}</button>
      )}
      {open && <JourneyModal onClose={() => setOpen(false)} />}
    </>
  );
}
