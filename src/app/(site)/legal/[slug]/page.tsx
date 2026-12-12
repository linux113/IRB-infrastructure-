import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE } from "@/lib/site";

const DOCS: Record<string, { title: string; body: string[] }> = {
  privacy: { title: "Privacy Policy", body: [
    "We collect only the information you submit through our contact form (name, email, optional phone number and message) so that we can respond to your enquiry.",
    "Submissions are stored in access-controlled systems, visible only to authorised staff, and are not sold or shared for marketing. IP addresses are stored only as keyed hashes for abuse prevention.",
    "We do not use advertising trackers. This website does not load third-party scripts.",
    `To request access, correction or deletion of your data, write to ${SITE.email}.`] },
  terms: { title: "Terms & Conditions", body: [
    "The content of this website is provided for general information. It does not constitute investment, legal or financial advice.",
    "All trademarks, logos and content remain the property of their respective owners. Unauthorised reproduction is prohibited.",
    "We may update this website and these terms at any time."] },
  disclaimer: { title: "Disclaimer", body: [
    "Some project details, statistics, milestones and sample news or documents on this website are indicative placeholders pending verification by the company and are labelled accordingly.",
    "Maps and routes are schematic. Imagery is illustrative unless stated otherwise.",
    "For official information, refer to documents published through the investor centre or on the stock exchanges."] },
};
export function generateStaticParams() { return Object.keys(DOCS).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const d = DOCS[(await params).slug]; return { title: d?.title ?? "Not found" }; }

export default async function Legal({ params }: { params: Promise<{ slug: string }> }) {
  const d = DOCS[(await params).slug];
  if (!d) notFound();
  return (
    <article className="container-x max-w-3xl pt-32 pb-20 sm:pt-40">
      <h1 className="font-heading text-4xl font-extrabold">{d.title}</h1>
      <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">Template text — to be reviewed and approved by the company&apos;s legal team before launch.</p>
      {d.body.map((p, i) => <p key={i} className="mt-5 leading-relaxed text-muted">{p}</p>)}
    </article>
  );
}
