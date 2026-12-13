"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, Search, X } from "lucide-react";
import Logo from "./ui/Logo";
import { NAV } from "@/lib/site";

interface Result { type: string; title: string; href: string; meta?: string }

function SearchBox({ onNavigate, className = "" }: { onNavigate?: () => void; className?: string }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); setState("idle"); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setState("loading");
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal });
        if (!r.ok) throw new Error();
        const j = (await r.json()) as { results: Result[] };
        setResults(j.results); setState(j.results.length ? "idle" : "empty"); setOpen(true);
      } catch (e) { if ((e as Error).name !== "AbortError") setState("error"); }
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, []);

  const go = (href: string) => { setOpen(false); setQ(""); onNavigate?.(); router.push(href); };
  return (
    <div ref={box} className={`relative ${className}`} role="search">
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].href); }} className="flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-4 py-2.5 backdrop-blur transition focus-within:border-cyan">
        <Search size={17} className="text-white/80" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => results.length && setOpen(true)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          type="search" placeholder="Search..." aria-label="Search the site" maxLength={60} autoComplete="off" className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-white/60 focus:outline-none" />
      </form>
      {open && q.trim().length >= 2 && (
        <div className="glass absolute right-0 top-full z-50 mt-2 w-[min(22rem,90vw)] overflow-hidden rounded-2xl p-2" role="listbox" aria-label="Search results">
          {state === "loading" && <p className="px-3 py-2 text-sm text-muted">Searching…</p>}
          {state === "empty" && <p className="px-3 py-2 text-sm text-muted">No results for “{q}”.</p>}
          {state === "error" && <p className="px-3 py-2 text-sm text-muted">Search is unavailable right now.</p>}
          {results.map((r) => (
            <button key={r.href + r.title} role="option" aria-selected="false" onClick={() => go(r.href)} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-white/10">
              <span className="min-w-0"><span className="block truncate font-medium">{r.title}</span>{r.meta && <span className="block truncate text-xs text-muted">{r.meta}</span>}</span>
              <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">{r.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => { const f = () => setScrolled(window.scrollY > 24); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden"; closeBtn.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", k); };
  }, [open]);

  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/") || (href === "/projects" && path === "/map"));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:font-bold focus:text-black">Skip to content</a>
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? "border-b border-white/10 bg-[#071426]/80 py-2.5 backdrop-blur-xl" : "border-b border-transparent bg-gradient-to-b from-[#071426]/90 to-transparent py-4"}`}>
        <div className="container-x flex items-center gap-4 lg:gap-8">
          <Link href="/" className="flex shrink-0 items-center gap-4" aria-label="IRB home">
            <Logo className="h-10 w-auto sm:h-12" />
            <span className="hidden h-11 w-px bg-white/25 min-[1400px]:block" aria-hidden />
            <span className="hidden whitespace-nowrap font-heading text-[16px] font-medium leading-tight text-white min-[1400px]:block">Engineering<br />India&apos;s Tomorrow</span>
          </Link>
          <nav aria-label="Primary" className="ml-auto hidden xl:block">
            <ul className="flex items-center gap-5 2xl:gap-7">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}
                    className={`relative whitespace-nowrap py-2 text-sm font-medium transition-colors hover:text-accent ${active(n.href) ? "text-accent" : "text-white/90"}`}>
                    {n.label}
                    <span className={`absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded bg-accent transition-transform duration-300 ${active(n.href) ? "scale-x-100" : "scale-x-0"}`} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-3 xl:ml-0">
            <SearchBox className="hidden w-40 lg:block 2xl:w-52" />
            <Link href="/projects" className="btn btn-primary hidden !px-5 sm:inline-flex">Explore Our Projects <ArrowRight size={16} /></Link>
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="mobile-nav" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 xl:hidden"><Menu size={20} /></button>
          </div>
        </div>
      </header>
      {open && (
        <div id="mobile-nav" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[60] overflow-y-auto bg-[#071426]/97 backdrop-blur-xl xl:hidden">
          <div className="container-x flex items-center justify-between py-4">
            <Logo className="h-10 w-auto" />
            <button ref={closeBtn} type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20"><X size={20} /></button>
          </div>
          <nav aria-label="Mobile" className="container-x mt-6">
            <ul className="space-y-1">
              {NAV.map((n) => (
                <li key={n.href}><Link href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`block rounded-xl px-4 py-3.5 font-heading text-2xl font-semibold ${active(n.href) ? "bg-white/5 text-accent" : "text-white"}`}>{n.label}</Link></li>
              ))}
              <li><Link href="/map" className="block rounded-xl px-4 py-3.5 font-heading text-2xl font-semibold text-white">India Map</Link></li>
            </ul>
            <SearchBox className="mt-6" onNavigate={() => setOpen(false)} />
            <Link href="/projects" className="btn btn-primary mt-6 w-full">Explore Our Projects <ArrowRight size={16} /></Link>
          </nav>
        </div>
      )}
    </>
  );
}
