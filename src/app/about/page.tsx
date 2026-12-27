import { Nav, Footer } from "@/components/site";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

export default async function AboutPage() {
  const user = await getSessionUser();
  const dashboardHref = user ? (user.role === "admin" ? "/admin" : "/dashboard") : null;
  return (
    <>
      <Nav />
      <main>
        <section style={{padding:"80px 0 40px"}}>
          <div className="container" style={{maxWidth:900}}>
            <p className="section-label">About GloboPay</p>
            <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(38px,5vw,60px)", margin:"0 0 20px", fontWeight:600, letterSpacing:"-0.02em"}}>
              Payments built for <em style={{color:"var(--brand)", fontStyle:"italic"}}>Tanzania.</em>
            </h1>
            <p className="section-lead" style={{maxWidth:760}}>
              GloboPay is a payment gateway that helps businesses across Tanzania accept mobile money, send payouts, and manage their money with confidence. We combine local payment rails with a modern API and a clear dashboard.
            </p>
          </div>
        </section>

        <section className="section" style={{paddingTop:10}}>
          <div className="container">
            <div className="grid-3">
              {[
                ["Our mission","Make it simple for any Tanzanian business — from a corner shop to a growing platform — to accept digital payments and get paid on time."],
                ["Our approach","We focus on reliability, clear pricing, and tools that work the way local businesses actually operate: mobile-first, fast, and transparent."],
                ["Our promise","Verified merchants, secure handling of sensitive data, and a support team that understands the local market."],
              ].map(([t,d]) => (
                <div key={t} className="card">
                  <h3 style={{margin:"0 0 10px", fontSize:22, fontWeight:700}}>{t}</h3>
                  <p className="muted" style={{margin:0, lineHeight:1.8}}>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{background:"#081614", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)"}}>
          <div className="container split-grid">
            <div>
              <p className="section-label">Why GloboPay</p>
              <h2 className="section-title">Built for trust.<br />Designed for growth.</h2>
              <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:14}}>
                {[
                  ["Local-first", "Built around Tanzanian mobile money networks and how businesses actually collect payments."],
                  ["Developer-friendly", "A clean REST API, webhooks, and dashboard tools that make integration straightforward."],
                  ["Transparent pricing", "Simple percentage fees with no setup or monthly charges."],
                  ["Secure by design", "Merchant verification, encrypted sensitive data, and auditable actions."],
                ].map(([t,d]) => (
                  <li key={t} style={{display:"flex", gap:12}}>
                    <span style={{color:"var(--brand)", fontWeight:800, marginTop:2}}>✓</span>
                    <div><div style={{fontWeight:700, marginBottom:4}}>{t}</div><div className="muted" style={{fontSize:14, lineHeight:1.75}}>{d}</div></div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card" style={{padding:34}}>
              <h3 style={{margin:"0 0 16px", fontSize:22, fontWeight:700}}>What you get with GloboPay</h3>
              <div style={{display:"grid", gap:0}}>
                {["Mobile money collections","Visa & Mastercard support","Payment links","Payouts API","Real-time dashboard","Signed webhooks","Merchant verification (KYC)"].map(x => (
                  <div key={x} style={{padding:"12px 0", borderBottom:"1px solid var(--line)", display:"flex", gap:10, alignItems:"center"}}>
                    <span style={{width:8, height:8, borderRadius:999, background:"var(--brand)", flex:"0 0 auto"}} />
                    <span>{x}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section style={{padding:"56px 0 88px"}}>
          <div className="container">
            <div className="cta-banner" style={{background:"linear-gradient(135deg,#123d33,#0c2621)", border:"1px solid #245c4d", borderRadius:24, display:"flex", justifyContent:"space-between", alignItems:"center", gap:28, flexWrap:"wrap"}}>
              <div>
                <h2 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(28px,4vw,42px)", margin:"0 0 10px", fontWeight:600}}>Ready to get started?</h2>
                <p className="muted" style={{margin:0}}>Create your GloboPay account and start accepting payments.</p>
              </div>
              {dashboardHref ? <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link> : <Link href="/register" className="btn btn-primary">Open an account</Link>}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
