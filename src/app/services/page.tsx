import { Nav, Footer } from "@/components/site";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

export default async function ServicesPage() {
  const user = await getSessionUser();
  const dashboardHref = user ? (user.role === "admin" ? "/admin" : "/dashboard") : null;
  return (
    <>
      <Nav />
      <main>
        <section style={{padding:"72px 0 40px", borderBottom:"1px solid var(--line)", background:"radial-gradient(ellipse 60% 60% at 80% 0%, #163d33 0%, transparent 70%)"}}>
          <div className="container">
            <p className="section-label">Products & pricing</p>
            <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(38px,5.2vw,62px)", margin:"0 0 18px", fontWeight:600, letterSpacing:"-0.02em", maxWidth:820}}>
              Everything you need to <em style={{color:"var(--brand)", fontStyle:"italic"}}>get paid.</em>
            </h1>
            <p className="section-lead">Collect, share, pay out, and manage your money with GloboPay — one account, one dashboard, one API.</p>
            <div style={{display:"flex", gap:12, flexWrap:"wrap"}}>
              {dashboardHref ? <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link> : <Link href="/register" className="btn btn-primary">Open an account</Link>}
              <Link href="/contact" className="btn btn-outline">Contact sales</Link>
            </div>
          </div>
        </section>

        {[
          { id:"collections", tag:"Collect", title:"Mobile Money Collections", desc:"Request payments directly on your customer’s phone with a USSD push. Customers confirm with their PIN and you are notified instantly.", points:["M-Pesa, Mixx by Yas, Airtel Money & HaloPesa","Real-time status and signed webhooks","Idempotency keys prevent duplicate charges","Simple REST API integration"] },
          { id:"payment-links", tag:"Share", title:"Payment Links", desc:"Create a branded checkout link in seconds and share it anywhere — WhatsApp, Instagram, SMS or email. Perfect for businesses without a website.", points:["Fixed or customer-entered amounts","Share on any channel","Track link status from your dashboard","No website or code required"] },
          { id:"payouts", tag:"Pay out", title:"Payouts & Settlements", desc:"Move money from your GloboPay balance to mobile money wallets when you need to pay suppliers, riders, or customers.", points:["Send to major Tanzanian mobile money networks","Transparent flat-fee pricing","Full payout history in your dashboard","API-driven disbursements"] },
          { id:"dashboard", tag:"Manage", title:"Merchant Dashboard", desc:"Everything about your money in one clear view: balances, transactions, payment links, payouts, and developer tools.", points:["Real-time balances and transaction history","Search and filter every transaction","API key management","Works beautifully on desktop and mobile"] },
          { id:"api", tag:"Build", title:"Payments API", desc:"A single REST API for collections, payouts, status checks, and balance. Built for developers who want clarity and reliability.", points:["Bearer-token authentication","Idempotent collection & payout requests","Webhook notifications","Clear error codes and responses"] },
        ].map((s, i) => (
          <section key={s.id} id={s.id} className="section" style={{background: i % 2 === 1 ? "#081614" : "transparent", borderTop:"1px solid var(--line)"}}>
            <div className="container split-grid">
              <div>
                <div style={{display:"inline-flex", padding:"6px 10px", borderRadius:8, background:"#133a31", color:"#7ee7c0", fontSize:12, fontWeight:700, marginBottom:16}}>{s.tag}</div>
                <h2 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(30px,4vw,44px)", margin:"0 0 14px", fontWeight:600, letterSpacing:"-0.02em"}}>{s.title}</h2>
                <p className="muted" style={{fontSize:17, lineHeight:1.85, margin:"0 0 20px", maxWidth:540}}>{s.desc}</p>
                <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:12}}>
                  {s.points.map(p => <li key={p} style={{display:"flex", gap:10, color:"var(--muted)"}}><span style={{color:"var(--brand)", fontWeight:800}}>✓</span><span>{p}</span></li>)}
                </ul>
              </div>
              <div className="card" style={{minHeight:220, display:"flex", alignItems:"center", justifyContent:"center", background:"linear-gradient(180deg,#112a25,#0c1e1a)"}}>
                <div style={{textAlign:"center", padding:20}}>
                  <div style={{fontSize:54, marginBottom:10, opacity:.9}}>{i===0?"📲":i===1?"🔗":i===2?"💸":i===3?"📊":"</>"}</div>
                  <div style={{fontWeight:700, fontSize:18, marginBottom:6}}>{s.title}</div>
                  <div className="muted" style={{fontSize:14}}>Built for Tanzanian businesses</div>
                </div>
              </div>
            </div>
          </section>
        ))}

        <section id="pricing" className="section" style={{borderTop:"1px solid var(--line)"}}>
          <div className="container">
            <div style={{textAlign:"center", maxWidth:680, margin:"0 auto 40px"}}>
              <p className="section-label" style={{justifyContent:"center"}}>Pricing</p>
              <h2 className="section-title">Simple, transparent pricing.</h2>
              <p className="section-lead" style={{margin:"0 auto"}}>Pay only when you get paid. No setup fees, no monthly fees, no contracts.</p>
            </div>
            <div className="split-grid" style={{gap:24, maxWidth:920, margin:"0 auto"}}>
              <div className="card" style={{padding:34, borderColor:"#2a6a5a"}}>
                <div className="pill green" style={{marginBottom:16}}>Mobile money</div>
                <div style={{display:"flex", alignItems:"baseline", gap:10, marginBottom:8}}>
                  <span style={{fontSize:56, fontWeight:800, color:"var(--brand)", letterSpacing:"-0.03em"}}>2%</span>
                  <span className="muted">per successful payment</span>
                </div>
                <p className="muted" style={{lineHeight:1.75, margin:"0 0 20px"}}>For M-Pesa, Mixx by Yas, Airtel Money, and HaloPesa collections.</p>
                <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:10}}>
                  {["No setup fee","No monthly fee","No fee on failed payments","Unlimited payment links","Full API access & webhooks"].map(x => (
                    <li key={x} style={{display:"flex", gap:10, fontSize:14, color:"var(--muted)"}}><span style={{color:"var(--brand)"}}>✓</span>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="card" style={{padding:34}}>
                <div className="pill" style={{marginBottom:16}}>Card payments</div>
                <div style={{display:"flex", alignItems:"baseline", gap:10, marginBottom:8}}>
                  <span style={{fontSize:56, fontWeight:800, letterSpacing:"-0.03em"}}>5%</span>
                  <span className="muted">per successful payment</span>
                </div>
                <p className="muted" style={{lineHeight:1.75, margin:"0 0 20px"}}>For Visa and Mastercard payments from local and international customers.</p>
                <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:10}}>
                  {["Visa & Mastercard","Local and international cards","Secure checkout flow","Same dashboard & reporting","Settled to your GloboPay balance"].map(x => (
                    <li key={x} style={{display:"flex", gap:10, fontSize:14, color:"var(--muted)"}}><span style={{color:"var(--brand)"}}>✓</span>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="card" style={{maxWidth:920, margin:"24px auto 0", padding:24, display:"flex", justifyContent:"space-between", gap:20, alignItems:"center", flexWrap:"wrap"}}>
              <div>
                <h3 style={{margin:"0 0 6px", fontSize:18, fontWeight:700}}>Processing high volumes?</h3>
                <p className="muted" style={{margin:0, fontSize:14}}>Contact us for volume-based rates and dedicated onboarding support.</p>
              </div>
              <Link href="/contact" className="btn btn-outline">Talk to sales</Link>
            </div>
          </div>
        </section>

        <section style={{padding:"20px 0 88px"}}>
          <div className="container">
            <div className="cta-banner" style={{background:"linear-gradient(135deg,#123d33,#0c2621)", border:"1px solid #245c4d", borderRadius:24, display:"flex", justifyContent:"space-between", alignItems:"center", gap:28, flexWrap:"wrap"}}>
              <div>
                <h2 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(28px,4vw,42px)", margin:"0 0 10px", fontWeight:600}}>Start accepting payments today.</h2>
                <p className="muted" style={{margin:0}}>Create a free account and go live after verification.</p>
              </div>
              {dashboardHref ? <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link> : <Link href="/register" className="btn btn-primary">Create free account</Link>}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
