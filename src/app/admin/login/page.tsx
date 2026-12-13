"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { api, setCsrf } from "@/components/admin/api";

type Step = "credentials" | "mfa" | "enroll";

export default function AdminLogin() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [qr, setQr] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);

  // Resume a half-finished login after reload.
  useEffect(() => { (async () => {
    const r = await api<{ stage: "mfa" | "enroll" | "full"; csrf: string }>("/api/admin/auth/me");
    if (!r.ok) return;
    setCsrf(r.data.csrf);
    if (r.data.stage === "full") router.replace("/admin"); else setStep(r.data.stage);
  })(); }, [router]);
  useEffect(() => { if (step === "enroll") api<{ qr: string; secret: string }>("/api/admin/auth/mfa/enroll").then((r) => r.ok && setQr(r.data)); }, [step]);

  async function creds(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    const r = await api<{ next: Step; csrf: string }>("/api/admin/auth/login", { body: { email: f.get("email"), password: f.get("password") } });
    setBusy(false);
    if (!r.ok) return setErr(r.status === 429 ? "Too many attempts. Please wait and try again." : "Invalid email or password.");
    setCsrf(r.data.csrf); setStep(r.data.next);
  }
  async function code(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const c = String(new FormData(e.currentTarget).get("code") || "").trim();
    const r = await api<{ csrf: string; recoveryCodes?: string[] }>(step === "enroll" ? "/api/admin/auth/mfa/enroll" : "/api/admin/auth/mfa/verify", { body: { code: c } });
    setBusy(false);
    if (!r.ok) { if (r.status === 401 && r.data.error === "Authentication required") { setStep("credentials"); return setErr("Session expired. Please sign in again."); } return setErr("Invalid code."); }
    setCsrf(r.data.csrf);
    if (r.data.recoveryCodes?.length) { setCodes(r.data.recoveryCodes); return; } // show once, then continue
    router.replace("/admin");
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center p-4">
      <Image src="/images/hero-aerial.jpg" alt="" fill className="-z-20 object-cover opacity-25" />
      <div className="glass glow-border w-full max-w-md rounded-3xl p-8">
        <Logo className="h-12 w-auto" />
        <h1 className="mt-6 flex items-center gap-2 font-heading text-2xl font-extrabold"><Lock size={20} className="text-accent" /> Administration</h1>
        <p className="mt-1 text-sm text-muted">Authorised personnel only. Activity is logged.</p>
        {step === "credentials" && (
          <form onSubmit={creds} className="mt-6 space-y-4">
            <div><label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-muted">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
            <div><label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-muted">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
            {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
            <button disabled={busy} className="btn btn-primary w-full">{busy ? <Loader2 className="animate-spin" size={16} /> : "Continue"}</button>
          </form>
        )}
        {codes && (
          <div className="mt-6 space-y-4" role="region" aria-label="Recovery codes">
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
              <p className="font-semibold">Save your recovery codes now</p>
              <p className="mt-1">Each code works once if you lose your authenticator. They are shown only this time and cannot be retrieved later.</p>
            </div>
            <ul className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/30 p-4 font-mono text-sm tracking-wider">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
            <button type="button" className="btn btn-ghost w-full" onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}>Copy codes</button>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-1" /> I have stored these codes somewhere safe.</label>
            <button type="button" disabled={!saved} className="btn btn-primary w-full disabled:opacity-50" onClick={() => router.replace("/admin")}>Continue to admin</button>
          </div>
        )}
        {!codes && (step === "mfa" || step === "enroll") && (
          <form onSubmit={code} className="mt-6 space-y-4">
            {step === "enroll" && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
                <p className="font-semibold">Set up two-factor authentication (required)</p>
                <p className="mt-1 text-muted">Scan with an authenticator app, then enter the 6-digit code.</p>
                {qr ? <div className="mt-3 flex flex-col items-center gap-2"><Image src={qr.qr} alt="TOTP QR code" width={180} height={180} unoptimized className="rounded-lg bg-white p-2" /><code className="break-all text-xs text-muted">{qr.secret}</code></div> : <p className="mt-3 text-muted">Loading…</p>}
              </div>
            )}
            <div><label htmlFor="code" className="mb-1.5 block text-xs font-semibold text-muted">{step === "enroll" ? "Authentication code" : "Authentication or recovery code"}</label><input id="code" name="code" inputMode={step === "enroll" ? "numeric" : "text"} maxLength={step === "enroll" ? 6 : 11} required autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} className="field tracking-[.25em]" />{step === "mfa" && <p className="mt-1.5 text-[11px] text-muted">Lost your device? Enter one of your single-use recovery codes (xxxxx-xxxxx).</p>}</div>
            {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
            <button disabled={busy} className="btn btn-primary w-full">{busy ? <Loader2 className="animate-spin" size={16} /> : step === "enroll" ? "Enable & sign in" : "Verify"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
