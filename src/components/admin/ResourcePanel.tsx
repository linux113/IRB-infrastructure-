"use client";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "./api";
import { askConfirm, notify } from "./dialog";

export interface Field { key: string; label: string; type: "text" | "textarea" | "select" | "number" | "date" | "checkbox"; options?: string[]; adminOnly?: boolean; optional?: boolean; step?: string }
type Row = Record<string, string | number | null>;

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const toDate = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10);

export default function ResourcePanel({ endpoint, title, fields, columns, role, defaults, note }: { endpoint: string; title: string; fields: Field[]; columns: string[]; role: "admin" | "editor"; defaults: Row; note?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await api<{ items: Row[] }>(endpoint); if (r.ok) setRows(r.data.items); }, [endpoint]);
  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!edit) return; setBusy(true); setMsg("");
    const f = new FormData(e.currentTarget); const body: Record<string, unknown> = {};
    for (const fl of fields) {
      if (fl.adminOnly && role !== "admin") continue;
      const raw = fl.type === "checkbox" ? f.get(fl.key) === "on" : String(f.get(fl.key) ?? "");
      if (fl.type === "checkbox") body[fl.key] = raw;
      else if (fl.type === "number") body[fl.key] = raw === "" ? (fl.optional ? null : undefined) : Number(raw);
      else if (fl.type === "date") body[fl.key] = raw ? Math.floor(new Date(raw + "T00:00:00Z").getTime() / 1000) : fl.optional ? null : undefined;
      else body[fl.key] = raw;
    }
    const isNew = edit.id === undefined;
    const r = await api(isNew ? endpoint : `${endpoint}/${edit.id}`, { method: isNew ? "POST" : "PATCH", body });
    setBusy(false);
    if (!r.ok) return setMsg(r.data.issues ? r.data.issues.map((i) => `${i.path}: ${i.message}`).join("; ") : r.data.error || "Failed");
    setEdit(null); load();
  }
  async function del(id: number) { if (!(await askConfirm("Delete this item permanently?"))) return; const r = await api(`${endpoint}/${id}`, { method: "DELETE" }); if (!r.ok) await notify(r.data.error || "Failed"); else load(); }

  return (
    <section aria-label={title}>
      <div className="flex items-center justify-between"><h2 className="font-heading text-xl font-bold">{title}</h2><button className="btn btn-primary !py-2.5" onClick={() => { setMsg(""); setEdit({ ...defaults }); }}><Plus size={15} /> New</button></div>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
      <div className="glass mt-4 overflow-x-auto rounded-2xl"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-muted"><tr>{columns.map((c) => <th key={c} className="px-4 py-3">{c}</th>)}<th className="px-4 py-3" /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id as number} className="border-t border-white/5">
            {columns.map((c) => <td key={c} className="max-w-[18rem] truncate px-4 py-3">{c === "published" || c === "verified" ? (r[c] ? "Yes" : "No") : c === "published_at" ? toDate(r[c] as number) : String(r[c] ?? "")}</td>)}
            <td className="whitespace-nowrap px-4 py-3 text-right"><button aria-label="Edit" className="p-1.5 text-muted hover:text-accent" onClick={() => { setMsg(""); setEdit(r); }}><Pencil size={15} /></button>{role === "admin" && <button aria-label="Delete" className="p-1.5 text-muted hover:text-red-400" onClick={() => del(r.id as number)}><Trash2 size={15} /></button>}</td>
          </tr>))}
          {!rows.length && <tr><td className="px-4 py-6 text-muted" colSpan={columns.length + 1}>Nothing here yet.</td></tr>}
        </tbody></table></div>
      {edit && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${edit.id ? "Edit" : "New"} ${title}`}>
          <form onSubmit={save} className="glass glow-border my-8 w-full max-w-2xl space-y-4 rounded-3xl p-6">
            <h3 className="font-heading text-lg font-bold">{edit.id ? "Edit" : "New"} — {title}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.filter((fl) => !(fl.adminOnly && role !== "admin")).map((fl) => {
                const v = edit[fl.key]; const wide = fl.type === "textarea";
                return (
                  <div key={fl.key} className={wide ? "sm:col-span-2" : ""}>
                    {fl.type === "checkbox" ? <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={fl.key} defaultChecked={!!v} className="h-4 w-4 accent-orange-500" /> {fl.label}</label> : (
                      <>
                        <label htmlFor={`f-${fl.key}`} className="mb-1 block text-xs font-semibold text-muted">{fl.label}</label>
                        {fl.type === "textarea" ? <textarea id={`f-${fl.key}`} name={fl.key} rows={5} defaultValue={String(v ?? "")} className="field" />
                          : fl.type === "select" ? <select id={`f-${fl.key}`} name={fl.key} defaultValue={String(v ?? fl.options![0])} className="field">{fl.options!.map((o) => <option key={o}>{o}</option>)}</select>
                          : <input id={`f-${fl.key}`} name={fl.key} type={fl.type} step={fl.step} defaultValue={fl.type === "date" ? (v ? toDate(v as number) : "") : String(v ?? "")} className="field"
                              onBlur={fl.key === "title" || fl.key === "name" ? (e) => { const s = e.currentTarget.form?.elements.namedItem("slug") as HTMLInputElement | null; if (s && !s.value) s.value = slugify(e.currentTarget.value); } : undefined} />}
                      </>)}
                  </div>);
              })}
            </div>
            {role !== "admin" && <p className="text-xs text-amber-200">Editors save drafts. An administrator must review and publish.</p>}
            {msg && <p role="alert" className="text-sm text-red-300">{msg}</p>}
            <div className="flex justify-end gap-3"><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button disabled={busy} className="btn btn-primary">{busy ? "Saving…" : "Save"}</button></div>
          </form>
        </div>
      )}
    </section>
  );
}
