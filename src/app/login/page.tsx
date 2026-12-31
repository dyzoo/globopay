"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { PasswordInput } from "@/components/password-input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed.");
      router.push(data.redirect || "/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally { setLoading(false); }
  }

  return (
    <main style={{minHeight:"100vh", display:"grid", placeItems:"center", padding:24, background:"radial-gradient(ellipse 60% 50% at 50% 0%, #163d33 0%, var(--bg) 70%)"}}>
      <div style={{width:"100%", maxWidth:460}}>
        <div style={{textAlign:"center", marginBottom:28}}>
          <Link href="/" style={{display:"inline-flex", alignItems:"center", marginBottom:18}}>
            <Logo size={180} variant="dark" />
          </Link>
          <h1 style={{fontSize:30, fontWeight:800, margin:"0 0 8px", letterSpacing:"-0.02em"}}>Welcome back</h1>
          <p className="muted" style={{margin:0}}>Sign in to your GloboPay merchant account.</p>
        </div>
        <div className="card" style={{padding:30}}>
          {error && <div className="form-error">{error}</div>}
          <form onSubmit={submit}>
            <div className="input-row">
              <label htmlFor="email">Email address</label>
              <input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@business.co.tz" required />
            </div>
            <div className="input-row">
              <label htmlFor="password">Password</label>
              <PasswordInput id="password" value={password} onChange={setPassword} placeholder="Your password" />
            </div>
            <button className="btn btn-primary" style={{width:"100%", marginTop:6}} type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
            <p className="muted" style={{marginTop:14, fontSize:13, textAlign:"right", marginBottom:0}}>
              <Link href="/forgot-password" style={{color:"var(--brand)"}}>Forgot password?</Link>
            </p>
          </form>
        </div>
        <p className="muted" style={{marginTop:20, fontSize:14, textAlign:"center"}}>
          Don&apos;t have an account? <Link href="/register" style={{color:"var(--brand)", fontWeight:600}}>Create one</Link>
        </p>
        <p className="muted" style={{marginTop:10, fontSize:12, textAlign:"center"}}>
          Payments processed securely by GloboPay.
        </p>
      </div>
    </main>
  );
}
