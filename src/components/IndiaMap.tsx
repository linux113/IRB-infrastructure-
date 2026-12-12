"use client";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection, MultiPolygon } from "geojson";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Minus, Plus, RotateCcw, X } from "lucide-react";
import geo from "@/data/india-states.json";
import type { Project } from "@/lib/repo";

const W = 760, H = 860;
const fc = geo as unknown as FeatureCollection<MultiPolygon, { name: string }>;
const MODE_COLOR: Record<string, string> = { BOT: "#ff8a24", TOT: "#19b9d5", HAM: "#8bd35a" };

interface View { k: number; x: number; y: number }
const clampK = (k: number) => Math.min(14, Math.max(1, k));

export default function IndiaMap({ projects, initialSlug, variant = "full", pin }: { projects: Project[]; initialSlug?: string; variant?: "full" | "mini"; pin?: { lat: number; lng: number; label: string } }) {
  // Projected coordinates can differ in the last digit between Node and the browser, so geometry is drawn client-side only.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const proj = useMemo(() => geoMercator().fitExtent([[18, 18], [W - 18, H - 18]], fc), []);
  const path = useMemo(() => geoPath(proj).digits(2), [proj]);
  const features = useMemo(() => fc.features.map((f) => ({ name: f.properties.name, d: path(f) || "" })), [path]);
  const stateSet = useMemo(() => new Set(projects.map((p) => p.state)), [projects]);
  // Rounded so server- and client-rendered markup are byte-identical (engines may differ in the last float digit).
  const r1 = (v: [number, number]): [number, number] => [Math.round(v[0] * 10) / 10, Math.round(v[1] * 10) / 10];
  const pts = useMemo(() => projects.map((p) => ({ p, xy: r1(proj([p.lng, p.lat]) as [number, number]), a: p.start_lng != null && p.start_lat != null ? r1(proj([p.start_lng, p.start_lat!]) as [number, number]) : null, b: p.end_lng != null && p.end_lat != null ? r1(proj([p.end_lng!, p.end_lat!]) as [number, number]) : null })), [projects, proj]);
  const pinXY = useMemo(() => (pin ? r1(proj([pin.lng, pin.lat]) as [number, number]) : null), [pin, proj]);

  const [mode, setMode] = useState<string>("All");
  const [selState, setSelState] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(initialSlug ?? null);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; vx: number; vy: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; k: number } | null>(null);

  const focusOn = useCallback((xy: [number, number], k: number) => setView({ k, x: W / 2 - xy[0] * k, y: H / 2 - xy[1] * k }), []);
  const constrain = (v: View): View => ({ k: v.k, x: Math.min(W * 0.4, Math.max(W - W * v.k - W * 0.4, v.x)), y: Math.min(H * 0.4, Math.max(H - H * v.k - H * 0.4, v.y)) });
  const zoomAt = useCallback((factor: number, cx = W / 2, cy = H / 2) => setView((v) => { const k = clampK(v.k * factor); const r = k / v.k; return constrain({ k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r }); }), []);

  useEffect(() => { if (variant === "mini" && pinXY) focusOn(pinXY, 5); }, [variant, pinXY, focusOn]);
  useEffect(() => { const s = pts.find((x) => x.p.slug === initialSlug); if (s) focusOn(s.xy, 3.2); }, [initialSlug, pts, focusOn]);

  const toSvg = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const onWheel = (e: React.WheelEvent) => { if (!(e.ctrlKey || e.metaKey) && variant === "mini") return; const p = toSvg(e); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y); };
  // React attaches wheel listeners passively; block page scroll while the pointer is over the map via a native listener.
  useEffect(() => { const el = svg.current; if (!el) return; const h = (e: WheelEvent) => { if (variant === "full" || e.ctrlKey || e.metaKey) e.preventDefault(); }; el.addEventListener("wheel", h, { passive: false }); return () => el.removeEventListener("wheel", h); }, [variant]);

  const onDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k }; drag.current = null; return; }
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const target = clampK(pinch.current.k * (d / pinch.current.d)); zoomAt(target / view.k); return; }
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    const r = svg.current!.getBoundingClientRect();
    if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) < 3) return;
    setView((v) => constrain({ k: v.k, x: d.vx + ((e.clientX - d.sx) / r.width) * W, y: d.vy + ((e.clientY - d.sy) / r.height) * H }));
  };
  const onUp = (e: React.PointerEvent) => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = null; if (drag.current?.id === e.pointerId) drag.current = null; };

  const visible = pts.filter((x) => mode === "All" || x.p.mode === mode);
  const sel = pts.find((x) => x.p.slug === selected)?.p;
  const stateProjects = selState ? projects.filter((p) => p.state === selState) : [];
  const inv = 1 / view.k;
  const reset = () => { setView({ k: 1, x: 0, y: 0 }); setSelState(null); setSelected(null); };

  return (
    <div className="relative">
      <div className="glass glow-border relative overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(25,185,213,0.10),transparent_65%)]">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={`w-full touch-none select-none ${variant === "mini" ? "aspect-[4/3] cursor-grab" : "max-h-[78vh] cursor-grab"}`} style={variant === "mini" ? undefined : { aspectRatio: `${W}/${H}` }}
          role="group" aria-label={variant === "mini" ? "Map showing the registered office location" : "Interactive map of India showing project locations"}
          onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} preserveAspectRatio={variant === "mini" ? "xMidYMid slice" : "xMidYMid meet"}>
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <linearGradient id="land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f3a63" /><stop offset="1" stopColor="#0a2644" /></linearGradient>
          </defs>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {mounted && <>
            <g filter="url(#glow)">
              {features.map((f) => {
                const has = stateSet.has(f.name), on = selState === f.name, hv = hover === f.name;
                return <path key={f.name} d={f.d} onClick={() => { if (!has) return; setSelState(on ? null : f.name); setSelected(null); }} onPointerEnter={() => setHover(f.name)} onPointerLeave={() => setHover(null)}
                  fill={on ? "rgba(255,138,36,0.28)" : has ? (hv ? "rgba(25,185,213,0.34)" : "rgba(25,185,213,0.20)") : "url(#land)"} stroke={on ? "#ff8a24" : "#2fb6e6"} strokeOpacity={on ? 1 : 0.65} strokeWidth={Number(((on ? 1.8 : 0.9) * inv).toFixed(3))} style={{ cursor: has ? "pointer" : "default", transition: "fill .2s" }}><title>{`${f.name}${has ? " — has projects" : ""}`}</title></path>;
              })}
            </g>
            {/* animated highway routes */}
            {variant === "full" && visible.map(({ p, a, b, xy }) => (a && b ? (
              <path key={`r-${p.slug}`} className="route" d={`M${a[0]},${a[1]} Q${((a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12).toFixed(1)},${((a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12).toFixed(1)} ${b[0]},${b[1]}`} fill="none" stroke={MODE_COLOR[p.mode]} strokeWidth={(selected === p.slug ? 3 : 1.7) * inv} strokeOpacity={selected && selected !== p.slug ? 0.25 : 0.9} strokeLinecap="round" style={{ display: xy ? undefined : "none" }} />
            ) : null))}
            {variant === "full" && visible.map(({ p, xy }) => {
              const on = selected === p.slug;
              return (
                <g key={p.slug} transform={`translate(${xy[0]} ${xy[1]}) scale(${inv})`} role="button" tabIndex={0} aria-label={`${p.name}, ${p.state}, ${p.mode}`} aria-pressed={on} style={{ cursor: "pointer", outline: "none" }}
                  onClick={(e) => { e.stopPropagation(); setSelected(p.slug); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(p.slug); } }}>
                  <circle r={on ? 9 : 6} fill={MODE_COLOR[p.mode]} opacity=".25" className="pulse-ring" />
                  <circle r={on ? 7 : 5} fill={MODE_COLOR[p.mode]} stroke="#fff" strokeWidth="1.6" />
                  <circle r="18" fill="transparent" />
                </g>
              );
            })}
            {pinXY && (
              <g transform={`translate(${pinXY[0]} ${pinXY[1]}) scale(${inv})`}>
                <circle r="10" fill="#ff8a24" opacity=".3" className="pulse-ring" />
                <path d="M0 0 C-8 -12 -12 -18 -12 -24 A12 12 0 1 1 12 -24 C12 -18 8 -12 0 0Z" fill="#ff8a24" stroke="#fff" strokeWidth="1.5" /><circle cy="-24" r="4.5" fill="#fff" />
              </g>
            )}
            </>}
          </g>
        </svg>

        <div className="absolute right-3 top-3 flex flex-col gap-2" role="group" aria-label="Map controls">
          <button type="button" onClick={() => zoomAt(1.5)} aria-label="Zoom in" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#071426]/80 backdrop-blur hover:border-accent hover:text-accent"><Plus size={18} /></button>
          <button type="button" onClick={() => zoomAt(1 / 1.5)} aria-label="Zoom out" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#071426]/80 backdrop-blur hover:border-accent hover:text-accent"><Minus size={18} /></button>
          <button type="button" onClick={() => (variant === "mini" && pinXY ? focusOn(pinXY, 5) : reset())} aria-label="Reset view" className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#071426]/80 backdrop-blur hover:border-accent hover:text-accent"><RotateCcw size={16} /></button>
        </div>

        {variant === "full" && (
          <>
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-2" role="group" aria-label="Filter by model">
              {["All", "BOT", "TOT", "HAM"].map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className="chip !bg-[#071426]/80 backdrop-blur aria-pressed:!bg-accent">{m !== "All" && <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: MODE_COLOR[m] }} />}{m}</button>)}
            </div>
            {(sel || selState) && (
              <aside className="glass absolute bottom-16 left-3 right-3 max-h-[55%] overflow-auto rounded-2xl p-4 sm:left-auto sm:right-16 sm:top-3 sm:bottom-auto sm:w-80" aria-live="polite">
                <button type="button" aria-label="Close" onClick={() => { setSelected(null); setSelState(null); }} className="absolute right-3 top-3 text-muted hover:text-white"><X size={16} /></button>
                {sel ? (
                  <>
                    <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: MODE_COLOR[sel.mode] }}>{sel.mode} · {sel.status}</p>
                    <h3 className="mt-1 pr-6 font-heading text-lg font-bold leading-snug">{sel.name}</h3><p className="text-sm text-muted">{sel.state}{sel.length_km ? ` · ≈ ${sel.length_km} km` : ""}</p>
                    <p className="mt-2 text-sm text-white/80">{sel.summary}</p>
                    <Link href={`/projects/${sel.slug}`} className="btn btn-primary mt-4 !py-2.5 !text-xs">View project <ArrowRight size={14} /></Link>
                  </>
                ) : (
                  <>
                    <p className="eyebrow">State</p><h3 className="mt-1 font-heading text-lg font-bold">{selState}</h3>
                    <ul className="mt-3 space-y-1.5 text-sm">{stateProjects.map((p) => <li key={p.slug}><button type="button" onClick={() => { setSelected(p.slug); const s = pts.find((x) => x.p.slug === p.slug); if (s) focusOn(s.xy, 3.2); }} className="text-left hover:text-accent">{p.name} <span className="text-muted">· {p.mode}</span></button></li>)}</ul>
                  </>
                )}
              </aside>
            )}
          </>
        )}
      </div>
      {variant === "full" && <p className="mt-3 text-xs text-muted">Drag to pan · scroll or pinch to zoom · click a state or marker. Routes are schematic; marker positions are approximate pending verified coordinates.</p>}
    </div>
  );
}
