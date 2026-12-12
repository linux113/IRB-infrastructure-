"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { api, setCsrf } from "@/components/admin/api";
import ResourcePanel from "@/components/admin/ResourcePanel";
import { AccountPanel, AuditPanel, DocumentsPanel, EnquiriesPanel, JOB_DEFAULTS, JOB_FIELDS, NEWS_DEFAULTS, NEWS_FIELDS, PROJECT_DEFAULTS, PROJECT_FIELDS, UsersPanel } from "@/components/admin/Panels";

type Role = "admin" | "editor";
const TABS: { id: string; label: string; admin?: boolean }[] = [
  { id: "enquiries", label: "Enquiries" }, { id: "news", label: "News" }, { id: "projects", label: "Projects" }, { id: "jobs", label: "Jobs" },
  { id: "documents", label: "Documents", admin: true }, { id: "users", label: "Users", admin: true }, { id: "audit", label: "Audit log", admin: true }, { id: "account", label: "Account" },
];

export default function AdminHome() {
  const router = useRouter();
  const [me, setMe] = useState<{ email: string; role: Role } | null>(null);
  const [tab, setTab] = useState("enquiries");

  useEffect(() => { (async () => {
    const r = await api<{ stage: string; csrf: string; user: { email: string; role: Role } }>("/api/admin/auth/me");
    if (!r.ok || r.data.stage !== "full") return router.replace("/admin/login");
    setCsrf(r.data.csrf); setMe(r.data.user);
  })(); }, [router]);
  async function logout() { await api("/api/admin/auth/logout", { method: "POST", body: {} }); router.replace("/admin/login"); }
  if (!me) return <p className="p-10 text-muted">Loading…</p>;
  const tabs = TABS.filter((t) => !t.admin || me.role === "admin");

  return (
    <div className="container-x py-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-4"><Logo className="h-10 w-auto" subtitle={false} /><span className="font-heading text-lg font-bold">Admin</span></div>
        <div className="flex items-center gap-4 text-sm"><span className="text-muted">{me.email} · <strong className="text-white">{me.role}</strong></span><button onClick={logout} className="btn btn-ghost !py-2"><LogOut size={14} /> Sign out</button></div>
      </header>
      <nav aria-label="Admin sections" className="mt-5 flex flex-wrap gap-2">{tabs.map((t) => <button key={t.id} className="chip" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}</nav>
      <div className="mt-8 pb-16">
        {tab === "enquiries" && <EnquiriesPanel role={me.role} />}
        {tab === "news" && <ResourcePanel endpoint="/api/admin/news" title="News" fields={NEWS_FIELDS} columns={["title", "category", "published_at", "published"]} role={me.role} defaults={NEWS_DEFAULTS} note="Content is plain text. Only administrators can publish." />}
        {tab === "projects" && <ResourcePanel endpoint="/api/admin/projects" title="Projects" fields={PROJECT_FIELDS} columns={["name", "state", "mode", "status", "verified", "published"]} role={me.role} defaults={PROJECT_DEFAULTS} note="Only mark “verified” once the company has confirmed the record and coordinates." />}
        {tab === "jobs" && <ResourcePanel endpoint="/api/admin/jobs" title="Job openings" fields={JOB_FIELDS} columns={["title", "department", "location", "published"]} role={me.role} defaults={JOB_DEFAULTS} note="Only publish real, approved vacancies." />}
        {tab === "documents" && me.role === "admin" && <DocumentsPanel />}
        {tab === "users" && me.role === "admin" && <UsersPanel />}
        {tab === "audit" && me.role === "admin" && <AuditPanel />}
        {tab === "account" && <AccountPanel />}
      </div>
    </div>
  );
}
