"use client";
import { useMemo, useState } from "react";
import ProjectCard from "./ProjectCard";
import type { Project } from "@/lib/repo";

const MODES = ["All", "BOT", "TOT", "HAM"] as const;
export default function ProjectsExplorer({ projects, initialMode = "All" }: { projects: Project[]; initialMode?: string }) {
  const [mode, setMode] = useState<string>((MODES as readonly string[]).includes(initialMode) ? initialMode : "All");
  const [state, setState] = useState("All");
  const [status, setStatus] = useState("All");
  const states = useMemo(() => ["All", ...Array.from(new Set(projects.map((p) => p.state))).sort()], [projects]);
  const statuses = useMemo(() => ["All", ...Array.from(new Set(projects.map((p) => p.status)))], [projects]);
  const list = projects.filter((p) => (mode === "All" || p.mode === mode) && (state === "All" || p.state === state) && (status === "All" || p.status === status));
  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter by model" className="flex flex-wrap gap-2">
          {MODES.map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className="chip px-5">{m}</button>)}
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-xs text-muted">State
            <select value={state} onChange={(e) => setState(e.target.value)} className="field !w-auto !py-2 text-sm">{states.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="flex items-center gap-2 text-xs text-muted">Status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="field !w-auto !py-2 text-sm">{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
        </div>
      </div>
      <p className="mt-6 text-sm text-muted" aria-live="polite">{list.length} {list.length === 1 ? "project" : "projects"} shown</p>
      {list.length ? (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((p, i) => <ProjectCard key={p.slug} p={p} priority={i < 3} />)}</div>
      ) : (
        <div className="glass mt-6 rounded-2xl p-10 text-center text-muted">No projects match these filters.<button className="ml-2 text-accent underline" onClick={() => { setMode("All"); setState("All"); setStatus("All"); }}>Reset filters</button></div>
      )}
    </div>
  );
}
