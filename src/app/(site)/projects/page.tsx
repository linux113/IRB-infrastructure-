import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import ProjectsExplorer from "@/components/ProjectsExplorer";
import { listProjects } from "@/lib/repo";

export const metadata: Metadata = { title: "Projects", description: "BOT, TOT and HAM highway projects across India — filter by state, model and status." };

export default async function Projects({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  const projects = listProjects();
  return (
    <>
      <PageHero accentTitle title="Our Projects" headline="Driving Progress Across India" image="/images/project-hills.jpg" text="Explore our highway portfolio by delivery model, state and status.">
        <Link href="/map" className="btn btn-ghost">View on India map <ArrowRight size={16} /></Link>
      </PageHero>
      <section className="section pt-4" aria-label="Project gallery">
        <div className="container-x">
          <ProjectsExplorer projects={projects} initialMode={mode} />
          <p className="mt-10 text-xs text-muted">Project details are indicative and are being verified by the company. Imagery is illustrative.</p>
        </div>
      </section>
    </>
  );
}
