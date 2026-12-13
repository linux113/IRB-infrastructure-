import Link from "next/link";
import { Hourglass, Layers, MapPin, Route, CarFront } from "lucide-react";
import CountUp from "./ui/CountUp";
import Reveal from "./ui/Reveal";
import { STATS } from "@/data/content";

const ICON = { route: Route, layers: Layers, pin: MapPin, car: CarFront, hourglass: Hourglass };

export default function StatsBar() {
  return (
    <Reveal delay={0.25}>
      <div className="glass glow-border rounded-2xl p-2 sm:p-3">
        <ul className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map((s, i) => { const I = ICON[s.icon]; return (
            <li key={s.label} className={`flex flex-col items-center gap-1 px-3 py-5 text-center ${i === 4 ? "col-span-2 sm:col-span-1" : ""} ${i > 0 ? "lg:border-l lg:border-white/10" : ""}`}>
              <I className="text-accent" size={26} strokeWidth={1.6} aria-hidden />
              <p className="font-heading text-2xl font-extrabold sm:text-[1.7rem]">
                <CountUp value={s.value} prefix={"prefix" in s ? s.prefix : ""} suffix={"suffix" in s ? s.suffix : ""} decimals={"decimals" in s ? s.decimals : 0} />
              </p>
              <p className="text-xs text-muted">{s.label}</p>
            </li>
          ); })}
        </ul>
      </div>
      <p className="mt-2 text-center text-[11px] text-white/45">Indicative company figures · <Link className="underline hover:text-accent" href="/legal/disclaimer">see disclaimer</Link></p>
    </Reveal>
  );
}
