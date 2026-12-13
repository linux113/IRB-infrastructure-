import Image from "next/image";
import Reveal from "./Reveal";

export default function PageHero({ title, headline, text, image, accentTitle = false, children, align = "left" }: { title: string; headline: string; text?: string; image?: string; accentTitle?: boolean; children?: React.ReactNode; align?: "left" | "center" }) {
  return (
    <header className="relative isolate overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-24">
      {image && (<><Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-55" /><div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071426] via-[#071426]/80 to-[#071426]/20" /><div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#071426] to-transparent" /></>)}
      <div className={`container-x ${align === "center" ? "text-center" : ""}`}>
        <Reveal>
          <h1 className="max-w-3xl font-heading text-4xl font-extrabold leading-[1.05] sm:text-6xl">
            <span className={accentTitle ? "text-accent" : "block text-white"}>{title}</span>
            <span className={`mt-2 block ${accentTitle ? "text-2xl font-semibold text-white sm:text-4xl" : "text-2xl font-medium text-white/90 sm:text-4xl"}`}>{headline}</span>
          </h1>
        </Reveal>
        {text && <Reveal delay={0.1}><p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{text}</p></Reveal>}
        {children && <Reveal delay={0.2}><div className="mt-8">{children}</div></Reveal>}
      </div>
    </header>
  );
}
