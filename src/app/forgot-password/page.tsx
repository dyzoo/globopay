"use client";
import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to request reset code.");
      setMsg({ type: "ok", text: data.message });
      setStep(2);
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to request reset code." });
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password.");
      setMsg({ type: "ok", text: data.message });
      setStep(1);
      setCode("");
      setPassword("");
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to reset password." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{minHeight:"100vh", display:"grid", placeItems:"center", padding:24, background:"radial-gradient(ellipse 60% 50% at 50% 0%, #163d33 0%, var(--bg) 70%)"}}>
      <div style={{width:"100%", maxWidth:460}}>
        <div style={{textAlign:"center", marginBottom:28}}>
          <Link href="/" style={{display:"inline-flex", alignItems:"center", marginBottom:18}}>
            <Logo size={180} variant="dark" />
          </Link>
          <h1 style={{fontSize:30, fontWeight:800, margin:"0 0 8px", letterSpacing:"-0.02em"}}>Reset password</h1>
          <p className="muted" style={{margin:0}}>We&apos;ll send a reset code to your registered phone number.</p>
        </div>
        <div className="card" style={{padding:30}}>
          {msg && <div className={msg.type === "ok" ? "form-success" : "form-error"}>{msg.text}</div>}
          {step === 1 ? (
            <form onSubmit={requestCode}>
              <div className="input-row">
                <label htmlFor="email">Email address</label>
                <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@business.co.tz" required />
              </div>
              <button className="btn btn-primary" style={{width:"100%", marginTop:6}} type="submit" disabled={loading}>
                {loading ? "Sending..." : "Send reset code"}
              </button>
            </form>
          ) : (
            <form onSubmit={resetPassword}>
              <div className="input-row">
                <label htmlFor="code">Reset code</label>
                <input id="code" value={code} onChange={e => setCode(e.target.value)} placeholder="6-digit code" maxLength={6} required />
              </div>
              <div className="input-row">
                <label htmlFor="password">New password</label>
                <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 10 characters" required />
                <div className="input-hint">Use at least 10 characters, including letters and numbers.</div>
              </div>
              <button className="btn btn-primary" style={{width:"100%", marginTop:6}} type="submit" disabled={loading}>
                {loading ? "Updating..." : "Update password"}
              </button>
            </form>
          )}
        </div>
        <p className="muted" style={{marginTop:20, fontSize:14, textAlign:"center"}}>
          <Link href="/login" style={{color:"var(--brand)", fontWeight:600}}>Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
