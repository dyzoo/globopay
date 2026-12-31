"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { PasswordInput } from "@/components/password-input";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<1|2>(1);
  const [form, setForm] = useState({
    name:"", email:"", phone:"", password:"", confirm:"",
    business_name:"", business_type:"", tin:"", brela:"", nida:"", business_address:"", agree:false,
  });
  function set<K extends keyof typeof form>(k:K, v:(typeof form)[K]) { setForm(p=>({...p,[k]:v})); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (step === 1) {
      if (!form.name || !form.email || !form.phone || !form.password) return setError("Please fill in all required fields.");
      if (form.password.length < 10 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) return setError("Password must be at least 10 characters and include letters and numbers.");
      if (form.password !== form.confirm) return setError("Passwords do not match.");
      setStep(2);
      return;
    }
    if (!form.agree) return setError("You must agree to the Terms and Privacy Policy.");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");
      router.push(data.redirect || "/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally { setLoading(false); }
  }

  return (
    <main style={{minHeight:"100vh", display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)"}}>
      <div style={{background:"linear-gradient(160deg,#0f2f28,#071311)", padding:"40px 48px", display:"flex", flexDirection:"column", justifyContent:"space-between", borderRight:"1px solid var(--line)"}}>
        <Link href="/" style={{display:"inline-flex", alignItems:"center"}}>
          <Logo size={150} variant="dark" />
        </Link>
        <div style={{maxWidth:480}}>
          <p className="section-label">Get started</p>
          <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:48, lineHeight:1.08, margin:"0 0 18px", fontWeight:600, letterSpacing:"-0.02em"}}>
            A payment gateway for <em style={{color:"var(--brand)", fontStyle:"italic"}}>your business.</em>
          </h1>
          <p className="muted" style={{fontSize:17, lineHeight:1.8, margin:"0 0 28px"}}>Collect mobile money, track every transaction, and manage payouts from one secure dashboard built for Tanzania.</p>
          <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:14}}>
            {["Merchant dashboard with real-time transactions","Your GloboPay API keys after approval","Signed webhooks and secure integrations","Payments processed through SettloPay"].map(x => (
              <li key={x} style={{display:"flex", gap:12, color:"#cfe3dc"}}><span style={{color:"var(--brand)", fontWeight:800}}>✓</span><span>{x}</span></li>
            ))}
          </ul>
        </div>
        <div className="muted" style={{fontSize:13}}>© 2026 GloboPay</div>
      </div>

        <div className="auth-panel" style={{padding:"40px 32px", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--bg)"}}>
          <div style={{width:"100%", maxWidth:480}}>
            <div className="auth-mobile-logo">
              <Link href="/" style={{display:"inline-flex", alignItems:"center"}}>
                <Logo size={140} variant="dark" />
              </Link>
            </div>
            <div style={{marginBottom:28}}>
            <div style={{display:"flex", gap:8, marginBottom:24}}>
              <div style={{height:4, flex:1, borderRadius:999, background:"var(--brand)"}} />
              <div style={{height:4, flex:1, borderRadius:999, background: step===2?"var(--brand)":"#1f3a35"}} />
            </div>
            <h2 style={{fontSize:30, fontWeight:800, margin:"0 0 8px", letterSpacing:"-0.02em"}}>{step===1?"Create your account":"Business details"}</h2>
            <p className="muted" style={{margin:0}}>{step===1?"The first step towards accepting payments with GloboPay.":"Tell us about your business so we can verify your account."}</p>
          </div>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={submit}>
            {step === 1 ? (
              <>
                <div className="input-row">
                  <label htmlFor="name">Full name *</label>
                  <input id="name" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Asha Juma" required />
                </div>
                <div className="input-row">
                  <label htmlFor="email">Email address *</label>
                  <input id="email" type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="you@business.co.tz" required />
                </div>
                <div className="input-row">
                  <label htmlFor="phone">Phone number *</label>
                  <input id="phone" value={form.phone} onChange={e=>set("phone",e.target.value)} placeholder="255712345678" required />
                </div>
                <div className="input-row">
                  <label htmlFor="password">Password *</label>
                  <PasswordInput id="password" value={form.password} onChange={v=>set("password",v)} placeholder="At least 10 characters" />
                  <div className="input-hint">Use at least 10 characters, including letters and numbers.</div>
                </div>
                <div className="input-row">
                  <label htmlFor="confirm">Confirm password *</label>
                  <PasswordInput id="confirm" value={form.confirm} onChange={v=>set("confirm",v)} placeholder="Re-enter your password" />
                </div>
                <button className="btn btn-primary" style={{width:"100%", marginTop:8}} type="submit">Continue</button>
              </>
            ) : (
              <>
                <div className="input-row">
                  <label htmlFor="business_name">Business / trading name *</label>
                  <input id="business_name" value={form.business_name} onChange={e=>set("business_name",e.target.value)} placeholder="Mama Ntilie Foods" required />
                </div>
                <div className="input-row">
                  <label htmlFor="business_type">Business type</label>
                  <select id="business_type" value={form.business_type} onChange={e=>set("business_type",e.target.value)}>
                    <option value="">Select business type</option>
                    <option>Retail & E-commerce</option>
                    <option>Food & Restaurant</option>
                    <option>Education</option>
                    <option>Transport & Logistics</option>
                    <option>NGO / Faith group</option>
                    <option>SaaS / Digital services</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="input-grid-2" style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:14}}>
                  <div className="input-row">
                    <label htmlFor="tin">TIN number</label>
                    <input id="tin" value={form.tin} onChange={e=>set("tin",e.target.value)} placeholder="TIN" />
                  </div>
                  <div className="input-row">
                    <label htmlFor="brela">BRELA number</label>
                    <input id="brela" value={form.brela} onChange={e=>set("brela",e.target.value)} placeholder="BRELA" />
                  </div>
                </div>
                <div className="input-row">
                  <label htmlFor="nida">NIDA number</label>
                  <input id="nida" value={form.nida} onChange={e=>set("nida",e.target.value)} placeholder="NIDA ID" />
                </div>
                <div className="input-row">
                  <label htmlFor="business_address">Business address</label>
                  <input id="business_address" value={form.business_address} onChange={e=>set("business_address",e.target.value)} placeholder="Dar es Salaam, Tanzania" />
                </div>
                <label style={{display:"flex", gap:10, alignItems:"flex-start", fontSize:13, color:"var(--muted)", margin:"8px 0 18px", lineHeight:1.7}}>
                  <input type="checkbox" checked={form.agree} onChange={e=>set("agree",e.target.checked)} style={{width:18, height:18, marginTop:2}} />
                  <span>I agree to the GloboPay <Link href="/terms" style={{color:"var(--brand)"}}>Terms of Service</Link> and <Link href="/privacy" style={{color:"var(--brand)"}}>Privacy Policy</Link>.</span>
                </label>
                <div style={{display:"flex", gap:10}}>
                  <button type="button" className="btn btn-outline" style={{flex:1}} onClick={()=>setStep(1)}>Back</button>
                  <button className="btn btn-primary" style={{flex:2}} type="submit" disabled={loading}>{loading?"Creating account...":"Create account"}</button>
                </div>
              </>
            )}
          </form>

          <p className="muted" style={{marginTop:22, fontSize:14, textAlign:"center"}}>
            Already have an account? <Link href="/login" style={{color:"var(--brand)", fontWeight:600}}>Sign in</Link>
          </p>
        </div>
      </div>
      <style>{`@media (max-width: 900px){ main{grid-template-columns:1fr !important;} main > div:first-child{display:none !important;} }`}</style>
    </main>
  );
}
