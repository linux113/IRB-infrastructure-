"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";

const TYPES = [["general", "General enquiry"], ["business", "Business enquiry"], ["investor", "Investor enquiry"], ["media", "Media enquiry"], ["careers", "Careers"]] as const;

export default function ContactForm({ initialType = "general" }: { initialType?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const started = useRef(0);
  useEffect(() => { started.current = Date.now(); }, []);
  const type = TYPES.some(([t]) => t === initialType) ? initialType : "general";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return; // double-submit guard
    const f = new FormData(e.currentTarget);
    const body = { type: f.get("type"), name: String(f.get("name") || ""), email: String(f.get("email") || ""), phone: String(f.get("phone") || ""), message: String(f.get("message") || ""), website: String(f.get("website") || ""), startedAt: started.current };
    setState("sending"); setErrors({}); setMsg("");
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) { setState("done"); (e.target as HTMLFormElement).reset(); return; }
      const j = await r.json().catch(() => ({}));
      if (r.status === 422 && j.issues) { setErrors(Object.fromEntries((j.issues as { path: string; message: string }[]).map((i) => [i.path, i.message]))); setMsg("Please check the highlighted fields."); }
      else setMsg(r.status === 429 ? "Too many submissions. Please try again later." : "Something went wrong. Please try again.");
      setState("error");
    } catch { setMsg("Network error. Please try again."); setState("error"); }
  }

  if (state === "done") return (
    <div className="glass glow-border flex flex-col items-center rounded-3xl p-10 text-center" role="status"><CheckCircle2 className="text-emerald-400" size={44} /><h3 className="mt-4 font-heading text-2xl font-bold">Thank you — message received</h3><p className="mt-2 text-muted">Our team will get back to you shortly.</p><button className="btn btn-ghost mt-6" onClick={() => { setState("idle"); started.current = Date.now(); }}>Send another message</button></div>
  );
  const err = (k: string) => errors[k] && <p id={`${k}-err`} className="mt-1 text-xs text-red-300">{errors[k]}</p>;
  return (
    <form onSubmit={submit} noValidate className="glass glow-border space-y-4 rounded-3xl p-6 sm:p-8" aria-label="Contact form">
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div><label htmlFor="type" className="mb-1.5 block text-xs font-semibold text-muted">Enquiry type</label><select id="type" name="type" defaultValue={type} className="field">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div><label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-muted">Your Name</label><input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Your Name" className="field" aria-invalid={!!errors.name} aria-describedby="name-err" />{err("name")}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-muted">Your Email</label><input id="email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="Your Email" className="field" aria-invalid={!!errors.email} aria-describedby="email-err" />{err("email")}</div>
        <div><label htmlFor="phone" className="mb-1.5 block text-xs font-semibold text-muted">Phone (optional)</label><input id="phone" name="phone" type="tel" maxLength={20} autoComplete="tel" placeholder="+91" className="field" aria-invalid={!!errors.phone} aria-describedby="phone-err" />{err("phone")}</div>
      </div>
      <div><label htmlFor="message" className="mb-1.5 block text-xs font-semibold text-muted">Your Message</label><textarea id="message" name="message" required minLength={10} maxLength={3000} rows={5} placeholder="Your Message" className="field resize-y" aria-invalid={!!errors.message} aria-describedby="message-err" />{err("message")}</div>
      {msg && <p role="alert" className="text-sm text-red-300">{msg}</p>}
      <button type="submit" disabled={state === "sending"} className="btn btn-primary disabled:opacity-60">{state === "sending" ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : <>Send Message <Send size={15} /></>}</button>
      <p className="text-[11px] text-muted">By submitting you agree to our <Link href="/legal/privacy" className="underline hover:text-accent">Privacy Policy</Link>.</p>
    </form>
  );
}
