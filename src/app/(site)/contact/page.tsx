import type { Metadata } from "next";
import { ArrowUpRight, Building2, Mail, Phone } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import IndiaMap from "@/components/IndiaMap";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Registered office, contact details and enquiry form for business, investor and media enquiries." };

export default async function Contact({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const { lat, lng } = SITE.officeLatLng;
  return (
    <>
      <PageHero accentTitle title="Contact Us" headline="We'd Love to Hear From You" />
      <section className="section pt-0"><div className="container-x grid gap-8 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <div className="space-y-5">
            <div className="glass glow-border rounded-2xl p-6"><h2 className="flex items-center gap-2 font-heading text-lg font-bold"><Building2 className="text-accent" size={20} /> Registered Office</h2>
              <address className="mt-3 not-italic leading-relaxed text-muted"><strong className="text-white">{SITE.name}</strong>{SITE.address.map((l) => <span key={l} className="block">{l}</span>)}</address></div>
            <div className="glass rounded-2xl p-6"><h2 className="font-heading text-lg font-bold">Corporate Office</h2><p className="mt-2 text-sm text-muted">Same as the registered office unless notified otherwise on this page.</p></div>
            <ul className="space-y-3">
              <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="glass flex items-center gap-4 rounded-2xl p-4 transition hover:border-accent"><Phone className="text-accent" /><span><span className="block text-xs text-muted">Phone</span><span className="font-semibold">{SITE.phone}</span></span></a></li>
              <li><a href={`mailto:${SITE.email}`} className="glass flex items-center gap-4 rounded-2xl p-4 transition hover:border-accent"><Mail className="text-accent" /><span><span className="block text-xs text-muted">Email</span><span className="font-semibold">{SITE.email}</span></span></a></li>
            </ul>
            <p className="text-sm text-muted">Use the form for <strong className="text-white">business</strong>, <strong className="text-white">investor</strong>, <strong className="text-white">media</strong> or <strong className="text-white">careers</strong> enquiries — choose the type from the list.</p>
          </div>
        </Reveal>
        <Reveal delay={0.1}><ContactForm initialType={type} /></Reveal>
      </div></section>
      <section className="section pt-0" aria-labelledby="map-title"><div className="container-x">
        <h2 id="map-title" className="font-heading text-2xl font-bold">Find us</h2>
        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
          <IndiaMap variant="mini" projects={[]} pin={{ lat, lng, label: "IRB" }} />
          <div className="glass rounded-2xl p-6"><p className="font-semibold">{SITE.name}</p><p className="mt-1 text-sm text-muted">{SITE.address.join(" ")}</p>
            <p className="mt-3 text-xs text-muted">Schematic locator; the pin is approximate. Use a full map service for turn-by-turn directions.</p>
            <a className="btn btn-ghost mt-4" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}>Open in OpenStreetMap <ArrowUpRight size={15} /></a></div>
        </div>
      </div></section>
    </>
  );
}
