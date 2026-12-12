"use client";
import { useState } from "react";
import { Download, FileText } from "lucide-react";
import type { Doc } from "@/lib/repo";
import { fmtDate, fmtSize } from "@/lib/format";

const TABS = [
  { id: "results", label: "Financial Results", cats: ["Quarterly Results"], anchor: "reports" },
  { id: "reports", label: "Reports", cats: ["Annual Report", "Sustainability Report"], anchor: "annual" },
  { id: "presentations", label: "Presentations", cats: ["Presentation"], anchor: "presentations" },
  { id: "announcements", label: "Announcements", cats: ["Announcement"], anchor: "announcements" },
  { id: "shareholding", label: "Shareholding", cats: ["Shareholding Pattern"], anchor: "shareholding" },
  { id: "governance", label: "Governance", cats: ["Governance"], anchor: "governance" },
] as const;

export default function InvestorTabs({ docs, initial = "results" }: { docs: Doc[]; initial?: string }) {
  const [tab, setTab] = useState<string>(TABS.some((t) => t.id === initial) ? initial : "results");
  const cur = TABS.find((t) => t.id === tab)!;
  const list = docs.filter((d) => (cur.cats as readonly string[]).includes(d.category));
  return (
    <div id="reports">
      <div role="tablist" aria-label="Investor documents" className="flex flex-wrap gap-x-7 gap-y-2 border-b border-white/10">
        {TABS.map((t) => (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="inv-panel" onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-white"}`}>{t.label}</button>
        ))}
      </div>
      <div id="inv-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6 space-y-3">
        {list.length === 0 && <div className="glass rounded-2xl p-8 text-center text-muted">No documents have been published in this section yet.</div>}
        {list.map((d) => (
          <div key={d.id} className="glass glow-border flex items-center gap-4 rounded-2xl p-4 transition hover:bg-white/[0.07]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400"><FileText size={22} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{d.title}{d.is_sample ? <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase text-muted">Sample</span> : null}</p>
              <p className="text-xs text-muted">PDF · {fmtSize(d.size)} · {d.period || fmtDate(d.created_at)}</p>
            </div>
            <a href={`/api/documents/${d.id}/download`} download className="btn btn-ghost !px-4 !py-2.5 !text-xs !text-accent !border-accent/60 hover:!bg-accent/10" aria-label={`Download ${d.title}`}>Download <Download size={14} /></a>
          </div>
        ))}
      </div>
    </div>
  );
}
