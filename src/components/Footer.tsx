import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import Logo from "./ui/Logo";
import { SITE } from "@/lib/site";
import { SOCIAL_ICONS } from "./ui/icons";

const QUICK = [["Home", "/"], ["About Us", "/about"], ["Projects", "/projects"], ["Investors", "/investors"], ["Sustainability", "/sustainability"], ["Media", "/media"], ["Careers", "/careers"]] as const;
const RES = [["Reports", "/investors?tab=reports"], ["Announcements", "/investors?tab=announcements"], ["Corporate Governance", "/investors?tab=governance"], ["Shareholding Pattern", "/investors?tab=shareholding"], ["Policies", "/legal/privacy"], ["Investor Enquiries", "/contact?type=investor"]] as const;

export default function Footer() {
  return (
    <footer className="relative isolate mt-10 overflow-hidden border-t border-white/10 bg-[#050f1e]/80">
      {/* animated light trails */}
      <svg className="pointer-events-none absolute -bottom-6 right-0 -z-10 h-64 w-[70%] opacity-80" viewBox="0 0 800 240" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id="ft" x1="0" x2="1"><stop offset="0" stopColor="#ff8a24" stopOpacity="0" /><stop offset=".6" stopColor="#ff8a24" stopOpacity=".9" /><stop offset="1" stopColor="#ffd09a" /></linearGradient></defs>
        <path d="M0 230 C 220 190, 420 130, 800 40" stroke="url(#ft)" strokeWidth="3" fill="none" />
        <path d="M0 238 C 260 210, 460 170, 800 90" stroke="url(#ft)" strokeWidth="1.6" fill="none" opacity=".7" />
        <path d="M0 220 C 200 160, 400 90, 800 -10" stroke="#19b9d5" strokeOpacity=".35" strokeWidth="1.5" fill="none" />
      </svg>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden" aria-hidden><div className="streak h-px w-1/3 bg-gradient-to-r from-transparent via-accent to-transparent" /></div>

      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <Logo className="h-16 w-auto" />
          <p className="mt-5 font-heading text-lg font-bold">Engineering India&apos;s Tomorrow</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">Building world-class infrastructure for a stronger, more connected India.</p>
          <ul className="mt-5 flex gap-2.5" aria-label="Social media">
            {SITE.social.map((s) => { const I = SOCIAL_ICONS[s.label]; return (
              <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/90 transition hover:-translate-y-0.5 hover:border-accent hover:text-accent"><I /></a></li>
            ); })}
          </ul>
        </div>
        <nav aria-label="Quick links"><h2 className="font-heading text-sm font-bold">Quick Links</h2><ul className="mt-4 space-y-2.5 text-sm text-muted">{QUICK.map(([l, h]) => <li key={h}><Link href={h} className="transition hover:text-accent">{l}</Link></li>)}</ul></nav>
        <nav aria-label="Investor resources"><h2 className="font-heading text-sm font-bold">Resources</h2><ul className="mt-4 space-y-2.5 text-sm text-muted">{RES.map(([l, h]) => <li key={l}><Link href={h} className="transition hover:text-accent">{l}</Link></li>)}</ul></nav>
        <div>
          <h2 className="font-heading text-sm font-bold">Contact</h2>
          <address className="mt-4 space-y-3 text-sm not-italic text-muted">
            <p><strong className="text-white">{SITE.name}</strong><br />{SITE.address.map((l) => <span key={l} className="block">{l}</span>)}</p>
            <p className="flex items-center gap-2"><Phone size={15} className="text-accent" /><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="hover:text-accent">{SITE.phone}</a></p>
            <p className="flex items-center gap-2"><Mail size={15} className="text-accent" /><a href={`mailto:${SITE.email}`} className="hover:text-accent">{SITE.email}</a></p>
          </address>
        </div>
      </div>
      <div className="container-x pb-8 text-center">
        <p className="font-heading text-[11px] font-extrabold tracking-[.28em] text-white/90 sm:text-sm">CONNECTING CITIES. EMPOWERING COMMUNITIES. BUILDING A STRONGER INDIA.</p>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} {SITE.name}. All Rights Reserved.</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            <li><Link href="/legal/privacy" className="hover:text-accent">Privacy Policy</Link></li>
            <li><Link href="/legal/terms" className="hover:text-accent">Terms &amp; Conditions</Link></li>
            <li><Link href="/legal/disclaimer" className="hover:text-accent">Disclaimer</Link></li>
            <li><a href="/sitemap.xml" className="hover:text-accent">Sitemap</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
