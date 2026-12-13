import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/repo";

const DOT: Record<string, string> = { Operational: "bg-emerald-400", "Under Construction": "bg-amber-400", Upcoming: "bg-sky-400" };

export default function ProjectCard({ p, priority = false }: { p: Project; priority?: boolean }) {
  return (
    <Link href={`/projects/${p.slug}`} className="group glass glow-border relative block overflow-hidden rounded-2xl transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_24px_60px_-20px_rgba(25,185,213,.45)]">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image src={p.image} alt={`${p.name}, ${p.state}`} fill priority={priority} sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-110" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/30 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-[#071426]/80 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-accent backdrop-blur">{p.mode}</span>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h3 className="font-heading text-lg font-bold leading-snug">{p.name}</h3>
          <p className="mt-0.5 text-sm text-muted">{p.state}</p>
        </div>
      </div>
      <div className="flex items-center justify-between px-4 py-3 text-xs text-muted">
        <span className="inline-flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${DOT[p.status]}`} />{p.status}</span>
        <span className="font-semibold text-white/80 transition group-hover:text-accent">Details →</span>
      </div>
    </Link>
  );
}
