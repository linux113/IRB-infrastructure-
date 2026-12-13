"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import { api } from "./api";
import { askConfirm, notify } from "./dialog";
import type { Field } from "./ResourcePanel";

const IMAGES = ["/images/project-hills.jpg", "/images/project-plains.jpg", "/images/project-city.jpg", "/images/hero-aerial.jpg", "/images/hq-building.jpg", "/images/sustainability.jpg", "/images/careers.jpg"];
const nowSec = () => Math.floor(Date.now() / 1000);

export const NEWS_FIELDS: Field[] = [
  { key: "title", label: "Title", type: "text" }, { key: "slug", label: "Slug", type: "text" },
  { key: "category", label: "Category", type: "select", options: ["News", "Press Release", "Media Coverage", "Award"] }, { key: "published_at", label: "Date", type: "date" },
  { key: "summary", label: "Summary", type: "textarea" }, { key: "body", label: "Body (plain text)", type: "textarea" },
  { key: "image", label: "Image", type: "select", options: IMAGES }, { key: "published", label: "Published", type: "checkbox", adminOnly: true },
];
export const NEWS_DEFAULTS = { category: "News", published_at: nowSec(), published: 0, image: IMAGES[1], body: "" };

export const PROJECT_FIELDS: Field[] = [
  { key: "name", label: "Name", type: "text" }, { key: "slug", label: "Slug", type: "text" }, { key: "state", label: "State", type: "text" },
  { key: "mode", label: "Model", type: "select", options: ["BOT", "TOT", "HAM"] }, { key: "status", label: "Status", type: "select", options: ["Operational", "Under Construction", "Upcoming"] },
  { key: "length_km", label: "Length (km)", type: "number", optional: true, step: "any" }, { key: "lat", label: "Latitude", type: "number", step: "any" }, { key: "lng", label: "Longitude", type: "number", step: "any" },
  { key: "start_lat", label: "Start latitude", type: "number", optional: true, step: "any" }, { key: "start_lng", label: "Start longitude", type: "number", optional: true, step: "any" },
  { key: "end_lat", label: "End latitude", type: "number", optional: true, step: "any" }, { key: "end_lng", label: "End longitude", type: "number", optional: true, step: "any" },
  { key: "summary", label: "Summary", type: "textarea" }, { key: "description", label: "Description", type: "textarea" }, { key: "image", label: "Image", type: "select", options: IMAGES },
  { key: "verified", label: "Verified by company", type: "checkbox", adminOnly: true }, { key: "published", label: "Published", type: "checkbox", adminOnly: true },
];
export const PROJECT_DEFAULTS = { mode: "BOT", status: "Operational", image: IMAGES[0], description: "", published: 0, verified: 0 };

export const JOB_FIELDS: Field[] = [
  { key: "title", label: "Title", type: "text" }, { key: "slug", label: "Slug", type: "text" }, { key: "department", label: "Department", type: "text" }, { key: "location", label: "Location", type: "text" },
  { key: "employment_type", label: "Type", type: "select", options: ["Full-time", "Contract", "Internship"] }, { key: "apply_by", label: "Apply by", type: "date", optional: true },
  { key: "description", label: "Description", type: "textarea" }, { key: "published", label: "Published", type: "checkbox", adminOnly: true },
];
export const JOB_DEFAULTS = { employment_type: "Full-time", published: 0 };

type R = Record<string, string | number | null>;
const ts = (n: number) => new Date(n * 1000).toLocaleString("en-IN", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }) + " UTC";

export function EnquiriesPanel({ role }: { role: "admin" | "editor" }) {
  const [rows, setRows] = useState<R[]>([]);
  const load = useCallback(async () => { const r = await api<{ items: R[] }>("/api/admin/enquiries"); if (r.ok) setRows(r.data.items); }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <section aria-label="Enquiries"><h2 className="font-heading text-xl font-bold">Enquiries</h2>
      <div className="mt-4 space-y-3">{rows.map((r) => (
        <article key={r.id as number} className="glass rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-semibold">{r.name} <span className="font-normal text-muted">· {r.email}{r.phone ? ` · ${r.phone}` : ""}</span></p>
            <div className="flex items-center gap-2"><span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] uppercase">{r.type}</span>
              <select aria-label="Status" value={r.status as string} onChange={async (e) => { await api(`/api/admin/enquiries/${r.id}`, { method: "PATCH", body: { status: e.target.value } }); load(); }} className="field !w-auto !py-1.5 text-xs">{["new", "in_progress", "resolved", "spam"].map((s) => <option key={s}>{s}</option>)}</select>
              {role === "admin" && <button aria-label="Delete" className="p-1.5 text-muted hover:text-red-400" onClick={async () => { if (await askConfirm("Delete this enquiry?")) { await api(`/api/admin/enquiries/${r.id}`, { method: "DELETE" }); load(); } }}><Trash2 size={15} /></button>}</div></div>
          {/* message is rendered as text (React-escaped) */}
          <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{r.message}</p><p className="mt-2 text-xs text-white/40">{ts(r.created_at as number)}</p>
        </article>))}
        {!rows.length && <p className="glass rounded-2xl p-6 text-muted">No enquiries yet.</p>}</div></section>
  );
}

export function DocumentsPanel() {
  const [rows, setRows] = useState<R[]>([]);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await api<{ items: R[] }>("/api/admin/documents"); if (r.ok) setRows(r.data.items); }, []);
  useEffect(() => { load(); }, [load]);
  async function up(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const r = await api("/api/admin/documents", { form: new FormData(e.currentTarget), method: "POST" });
    setBusy(false); if (!r.ok) return setMsg(r.data.error || "Upload failed"); (e.target as HTMLFormElement).reset(); load();
  }
  return (
    <section aria-label="Documents"><h2 className="font-heading text-xl font-bold">Investor documents</h2>
      <form onSubmit={up} className="glass mt-4 grid gap-3 rounded-2xl p-5 sm:grid-cols-2" aria-label="Upload document">
        <input name="title" required minLength={3} maxLength={200} placeholder="Document title" className="field" aria-label="Title" />
        <select name="category" className="field" aria-label="Category">{["Annual Report", "Quarterly Results", "Presentation", "Announcement", "Shareholding Pattern", "Governance", "Sustainability Report"].map((c) => <option key={c}>{c}</option>)}</select>
        <input name="period" maxLength={40} placeholder="Period (e.g. Q4 FY25)" className="field" aria-label="Period" />
        <input name="file" type="file" accept="application/pdf,.pdf" required className="field" aria-label="PDF file" />
        <div className="sm:col-span-2 flex items-center gap-4"><button disabled={busy} className="btn btn-primary"><Upload size={15} /> {busy ? "Uploading…" : "Upload (saved as unpublished)"}</button><span className="text-xs text-muted">PDF only · max 8 MB · scanned for active content</span></div>
        {msg && <p role="alert" className="sm:col-span-2 text-sm text-red-300">{msg}</p>}
      </form>
      <div className="glass mt-4 overflow-x-auto rounded-2xl"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-muted"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Published</th><th className="px-4 py-3" /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id as number} className="border-t border-white/5"><td className="px-4 py-3">{r.title}{r.is_sample ? <span className="ml-2 rounded bg-white/10 px-1.5 text-[10px]">SAMPLE</span> : null}</td><td className="px-4 py-3">{r.category}</td><td className="px-4 py-3">{r.period}</td>
            <td className="px-4 py-3"><label className="flex items-center gap-2"><input type="checkbox" checked={!!r.published} className="accent-orange-500" onChange={async (e) => { await api(`/api/admin/documents/${r.id}`, { method: "PATCH", body: { published: e.target.checked } }); load(); }} /> {r.published ? "Live" : "Draft"}</label></td>
            <td className="whitespace-nowrap px-4 py-3 text-right"><a aria-label="Download" className="inline-block p-1.5 text-muted hover:text-accent" href={`/api/admin/documents/${r.id}/download`}><Download size={15} /></a><button aria-label="Delete" className="p-1.5 text-muted hover:text-red-400" onClick={async () => { if (await askConfirm("Delete this document and its file?")) { await api(`/api/admin/documents/${r.id}`, { method: "DELETE" }); load(); } }}><Trash2 size={15} /></button></td></tr>))}
          {!rows.length && <tr><td colSpan={5} className="px-4 py-6 text-muted">No documents.</td></tr>}</tbody></table></div></section>
  );
}

export function UsersPanel() {
  const [rows, setRows] = useState<R[]>([]); const [msg, setMsg] = useState("");
  const load = useCallback(async () => { const r = await api<{ items: R[] }>("/api/admin/users"); if (r.ok) setRows(r.data.items); }, []);
  useEffect(() => { load(); }, [load]);
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(""); const f = new FormData(e.currentTarget);
    const r = await api("/api/admin/users", { body: { email: f.get("email"), role: f.get("role"), password: f.get("password") } });
    if (!r.ok) return setMsg(r.data.problems?.join("; ") || r.data.error || "Failed"); (e.target as HTMLFormElement).reset(); load();
  }
  const patch = async (id: number, body: object) => { const r = await api(`/api/admin/users/${id}`, { method: "PATCH", body }); if (!r.ok) await notify(r.data.error || "Failed"); load(); };
  return (
    <section aria-label="Users"><h2 className="font-heading text-xl font-bold">Users</h2>
      <form onSubmit={create} className="glass mt-4 grid gap-3 rounded-2xl p-5 sm:grid-cols-4" aria-label="Create user">
        <input name="email" type="email" required placeholder="email" className="field" aria-label="Email" /><select name="role" className="field" aria-label="Role"><option>editor</option><option>admin</option></select>
        <input name="password" type="password" required minLength={12} placeholder="Temporary password (12+ chars)" autoComplete="new-password" className="field" aria-label="Temporary password" /><button className="btn btn-primary">Create user</button>
        <p className="text-xs text-muted sm:col-span-4">New users must enrol in two-factor authentication at their first sign-in.</p>{msg && <p role="alert" className="text-sm text-red-300 sm:col-span-4">{msg}</p>}
      </form>
      <div className="glass mt-4 overflow-x-auto rounded-2xl"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-muted"><tr><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">MFA</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id as number} className="border-t border-white/5"><td className="px-4 py-3">{r.email}</td><td className="px-4 py-3">{r.role}</td><td className="px-4 py-3">{r.mfa_enabled ? "Enrolled" : "Pending"}</td><td className="px-4 py-3">{r.disabled ? "Disabled" : "Active"}</td>
          <td className="whitespace-nowrap px-4 py-3 text-right"><button className="chip" onClick={() => patch(r.id as number, { disabled: !r.disabled })}>{r.disabled ? "Enable" : "Disable"}</button> <button className="chip" onClick={() => patch(r.id as number, { role: r.role === "admin" ? "editor" : "admin" })}>Make {r.role === "admin" ? "editor" : "admin"}</button></td></tr>)}</tbody></table></div></section>
  );
}

export function AuditPanel() {
  const [rows, setRows] = useState<R[]>([]);
  useEffect(() => { api<{ items: R[] }>("/api/admin/audit").then((r) => r.ok && setRows(r.data.items)); }, []);
  return (
    <section aria-label="Audit log"><h2 className="font-heading text-xl font-bold">Audit log</h2><p className="mt-1 text-xs text-muted">Most recent 300 security-relevant events. Passwords, tokens and codes are never recorded.</p>
      <div className="glass mt-4 overflow-x-auto rounded-2xl"><table className="w-full text-left text-xs"><thead className="uppercase text-muted"><tr><th className="px-3 py-3">Time</th><th className="px-3 py-3">Actor</th><th className="px-3 py-3">Action</th><th className="px-3 py-3">Target</th><th className="px-3 py-3">Outcome</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id as number} className="border-t border-white/5"><td className="whitespace-nowrap px-3 py-2">{ts(r.ts as number)}</td><td className="px-3 py-2">{r.actor_email || "—"}</td><td className="px-3 py-2 font-mono">{r.action}</td><td className="px-3 py-2">{r.target || ""}</td><td className={`px-3 py-2 ${r.outcome === "success" ? "text-emerald-300" : "text-red-300"}`}>{r.outcome}</td></tr>)}</tbody></table></div></section>
  );
}

function RecoveryCodes() {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api<{ remaining: number }>("/api/admin/auth/recovery").then((r) => r.ok && setRemaining(r.data.remaining)); }, []);
  async function regen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg("");
    const f = new FormData(e.currentTarget);
    const r = await api<{ recoveryCodes: string[]; remaining: number }>("/api/admin/auth/recovery", { body: { password: f.get("password") } });
    if (!r.ok) return setMsg(r.status === 429 ? "Too many attempts. Please wait." : "Password is incorrect.");
    setCodes(r.data.recoveryCodes); setRemaining(r.data.remaining); (e.target as HTMLFormElement).reset();
  }
  return (
    <div className="mt-10"><h2 className="font-heading text-xl font-bold">Recovery codes</h2>
      <p className="mt-1 text-sm text-muted">Single-use codes for signing in if you lose your authenticator. {remaining !== null && <strong className="text-white">{remaining} unused.</strong>} Generating new codes invalidates all previous ones.</p>
      <form onSubmit={regen} className="glass mt-4 max-w-md space-y-3 rounded-2xl p-5">
        <input name="password" type="password" required autoComplete="current-password" placeholder="Confirm with your password" className="field" aria-label="Password" />
        <button className="btn btn-primary">Generate new codes</button>
        {msg && <p role="alert" className="text-sm text-red-300">{msg}</p>}
      </form>
      {codes && (<div className="glass mt-4 max-w-md rounded-2xl p-5" role="region" aria-label="New recovery codes"><p className="text-sm text-amber-100">Store these now — they will not be shown again.</p><ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm tracking-wider">{codes.map((c) => <li key={c}>{c}</li>)}</ul></div>)}
    </div>
  );
}

export function AccountPanel() {
  const [msg, setMsg] = useState("");
  async function change(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(""); const f = new FormData(e.currentTarget);
    const r = await api("/api/admin/auth/password", { body: { current: f.get("current"), next: f.get("next") } });
    setMsg(r.ok ? "Password changed. Other sessions were signed out." : r.data.problems?.join("; ") || r.data.error || "Failed"); if (r.ok) (e.target as HTMLFormElement).reset();
  }
  return (
    <section aria-label="Account"><h2 className="font-heading text-xl font-bold">Change password</h2>
      <form onSubmit={change} className="glass mt-4 max-w-md space-y-3 rounded-2xl p-5"><input name="current" type="password" required autoComplete="current-password" placeholder="Current password" className="field" aria-label="Current password" /><input name="next" type="password" required minLength={12} autoComplete="new-password" placeholder="New password (12+ characters)" className="field" aria-label="New password" /><button className="btn btn-primary">Update password</button>{msg && <p role="status" className="text-sm text-muted">{msg}</p>}</form><RecoveryCodes /></section>
  );
}
