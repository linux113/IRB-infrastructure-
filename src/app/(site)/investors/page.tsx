import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import InvestorTabs from "@/components/InvestorTabs";
import Reveal from "@/components/ui/Reveal";
import { listDocs } from "@/lib/repo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Investor Relations", description: "Financial results, annual reports, presentations, announcements, shareholding pattern and governance documents." };

const BARS = [28, 36, 31, 44, 52, 48, 62, 70, 66, 82, 94];

export default async function Investors({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const docs = listDocs();
  return (
    <>
      <PageHero title="Investor Relations" headline="Creating Long-Term Value" text="Official reports, results and announcements for shareholders, analysts and institutional investors." />
      <section className="section pt-2">
        <div className="container-x grid gap-10 lg:grid-cols-[1.25fr_1fr]">
          <Reveal><InvestorTabs docs={docs} initial={tab} />
            <p className="mt-6 text-xs text-muted">Documents are served as download-only PDFs from protected storage. Items marked “Sample” are placeholders until official files are uploaded by an administrator.</p></Reveal>
          <Reveal delay={0.1}>
            <div className="space-y-6">
              <div className="glass glow-border relative overflow-hidden rounded-3xl p-6" aria-hidden>
                <svg viewBox="0 0 400 220" className="w-full"><defs><linearGradient id="bar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1d4ed8" /><stop offset="1" stopColor="#19b9d5" /></linearGradient></defs>
                  {BARS.map((h, i) => <rect key={i} x={14 + i * 34} y={210 - h * 1.9} width="22" height={h * 1.9} rx="3" fill="url(#bar)" opacity={0.45 + i * 0.05} />)}
                  <path d="M10 170 L90 140 L160 150 L230 100 L300 70 L380 22" stroke="#ff8a24" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M362 18 L384 20 L376 40" stroke="#ff8a24" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <p className="mt-1 text-center text-[11px] text-muted">Decorative illustration — not company data</p>
              </div>
              <div className="glass glow-border rounded-3xl p-6">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold"><Building2 size={18} className="text-accent" /> Stock information</h2>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-center"><div className="rounded-xl border border-white/10 p-4"><dt className="text-xs text-muted">NSE</dt><dd className="font-heading text-2xl font-extrabold text-accent">{SITE.nse}</dd></div><div className="rounded-xl border border-white/10 p-4"><dt className="text-xs text-muted">BSE</dt><dd className="font-heading text-2xl font-extrabold text-cyan">{SITE.bse}</dd></div></dl>
                <p className="mt-4 text-sm text-muted">Live prices are published by the exchanges. We do not display delayed or cached quotes.</p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <a className="inline-flex items-center gap-1 text-accent hover:underline" href={`https://www.nseindia.com/get-quotes/equity?symbol=${SITE.nse}`} target="_blank" rel="noopener noreferrer">NSE quote <ArrowUpRight size={14} /></a>
                  <a className="inline-flex items-center gap-1 text-accent hover:underline" href="https://www.bseindia.com/" target="_blank" rel="noopener noreferrer">BSE website <ArrowUpRight size={14} /></a>
                </div>
              </div>
              <div className="glass rounded-3xl p-6"><h2 className="font-heading text-lg font-bold">Investor enquiries</h2><p className="mt-2 text-sm text-muted">Questions about shareholding, dividends or filings?</p><Link href="/contact?type=investor" className="btn btn-primary mt-4">Contact investor relations</Link></div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
