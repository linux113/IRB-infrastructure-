import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap, HeartHandshake, Lightbulb, Users } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { fmtDate, listJobs } from "@/lib/repo";

export const metadata: Metadata = { title: "Careers", description: "Grow with IRB — culture, learning and development, and current openings." };

const VALUES = [
  { icon: Users, title: "Great Work Culture", text: "Collaborative teams, clear ownership and respect for every role on site and in the office." },
  { icon: GraduationCap, title: "Learning & Growth", text: "Structured onboarding, on-the-job mentoring and technical training in construction, operations and finance." },
  { icon: HeartHandshake, title: "Inclusive Workplace", text: "A workplace where people from every background can contribute and progress." },
  { icon: Lightbulb, title: "Meaningful Impact", text: "Your work connects cities and communities and is used by millions of people every day." },
];

export default function Careers() {
  const jobs = listJobs();
  return (
    <>
      <PageHero title="Careers" headline="Grow With Us. Build Tomorrow." image="/images/careers.jpg" text="Be a part of our journey to build a better tomorrow.">
        <Link href="#openings" className="btn btn-primary">View Openings <ArrowRight size={16} /></Link>
      </PageHero>
      <section className="section pt-4"><div className="container-x">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{VALUES.map((v, i) => <Reveal as="li" key={v.title} delay={i * 0.07}><div className="glass glow-border h-full rounded-2xl p-6 text-center"><v.icon className="mx-auto text-accent" size={30} strokeWidth={1.5} /><h3 className="mt-4 font-heading text-base font-bold">{v.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p></div></Reveal>)}</ul>
      </div></section>
      <section id="openings" className="section pt-0" aria-labelledby="jobs-title"><div className="container-x">
        <SectionHeading eyebrow="Career opportunities" title="Current openings" id="jobs-title" />
        <div className="mt-8 space-y-4">
          {jobs.length === 0 && (
            <div className="glass glow-border rounded-2xl p-8"><Briefcase className="text-accent" /><h3 className="mt-3 font-heading text-xl font-bold">No vacancies are published right now</h3><p className="mt-2 max-w-2xl text-muted">We only list roles that are currently open. You can still introduce yourself — send us a note and our HR team will keep your details in mind for future requirements.</p><Link href="/contact?type=careers" className="btn btn-primary mt-5">Send a general enquiry <ArrowRight size={16} /></Link></div>
          )}
          {jobs.map((j) => (
            <article key={j.id} className="glass glow-border rounded-2xl p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-heading text-xl font-bold">{j.title}</h3><p className="mt-1 text-sm text-muted">{j.department} · {j.location} · {j.employment_type}{j.apply_by ? ` · Apply by ${fmtDate(j.apply_by)}` : ""}</p></div><Link href={`/contact?type=careers&role=${encodeURIComponent(j.slug)}`} className="btn btn-primary !py-2.5">Apply <ArrowRight size={15} /></Link></div><p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">{j.description}</p></article>
          ))}
        </div>
      </div></section>
      <section className="section pt-0"><div className="container-x grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-2xl p-8"><h2 className="font-heading text-2xl font-bold">Employee development</h2><p className="mt-3 leading-relaxed text-muted">From graduate engineers to senior project leaders, we invest in structured learning: safety and quality certification, project-management practice, and mentoring by experienced site and operations leaders.</p></div>
        <div className="glass rounded-2xl p-8"><h2 className="font-heading text-2xl font-bold">How to apply</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-muted"><li>Pick an open role above (or send a general enquiry).</li><li>Share your profile and relevant experience through the form — we never ask for payment or bank details.</li><li>Shortlisted candidates are contacted by the HR team.</li></ol></div>
      </div></section>
    </>
  );
}
