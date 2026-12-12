"use client";
import dynamic from "next/dynamic";
const ProjectModel = dynamic(() => import("./three/ProjectModel"), { ssr: false, loading: () => <div className="h-[360px] animate-pulse rounded-2xl bg-white/5" /> });
export default function ProjectModelLoader({ mode }: { mode: string }) {
  return <ProjectModel mode={mode} />;
}
