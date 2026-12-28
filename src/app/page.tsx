import Image from "next/image";
import Link from "next/link";
import { Nav, Footer } from "@/components/site";
import { ProviderCarousel } from "@/components/provider-carousel";
import { Typewriter } from "@/components/typewriter";
import { getSessionUser } from "@/lib/auth";

export default async function Home() {
  const user = await getSessionUser();
  const dashboardHref = user ? (user.role === "admin" ? "/admin" : "/dashboard") : null;
  return (
    <>
      <Nav />
      <main>
        {/* HERO */}
        <section className="hero-section" style={{position:"relative", overflow:"hidden"}}>
          <div style={{position:"absolute", inset:0, background:"radial-gradient(ellipse 70% 60% at 70% 20%, #1a5c4a55, transparent 70%), radial-gradient(ellipse 40% 40% at 10% 80%, #0f3d3255, transparent 70%)", pointerEvents:"none"}} />
          <div className="container split-grid-left" style={{position:"relative"}}>
            <div>

              <h1>
                <Typewriter phrases={["The smarter way to move money.", "Get Paid by Every Customer"]} />
              </h1>
              <p>
                GloboPay gives Tanzanian businesses one platform to collect mobile money, accept card payments, send payouts, and track every shilling in real time.
              </p>
              <div style={{display:"flex", gap:14, flexWrap:"wrap", marginBottom:28}}>
                {dashboardHref ? (
                  <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link>
                ) : (
                  <>
                    <Link href="/register" className="btn btn-primary">Create free account</Link>
                    <Link href="/docs" className="btn btn-outline">View API docs</Link>
                  </>
                )}
              </div>
              <div style={{display:"flex", gap:18, flexWrap:"wrap", color:"var(--muted)", fontSize:13}}>
                <span>✓ No setup fees</span>
                <span>✓ Go live after KYC</span>
                <span>✓ Real-time webhooks</span>
              </div>
            </div>

            <div className="pos-stage">
              <div className="pos-glow" />
              <div className="pos-card">
                <div className="pos-sheen" />
                <div className="pos-float">
                  <Image className="pos-image" src="/globopos.png" alt="GloboPay POS terminal" width={1312} height={1199} priority />
                </div>
                <ProviderCarousel />
              </div>
            </div>
          </div>
        </section>

        {/* TRUST STRIP */}
        <section style={{padding:"10px 0 20px", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)", background:"#081614"}}>
          <div className="container" style={{display:"flex", gap:28, justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", paddingTop:18, paddingBottom:18}}>
            <span className="muted" style={{fontSize:14}}>Accept payments from every major network in Tanzania</span>
            <div style={{display:"flex", gap:22, flexWrap:"wrap", alignItems:"center", color:"#b7d6cc", fontWeight:600, fontSize:14}}>
              <span>Vodacom M-Pesa</span>
              <span>Mixx by Yas</span>
              <span>Airtel Money</span>
              <span>HaloPesa</span>
              <span style={{color:"var(--muted)"}}>Visa / Mastercard</span>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="section" style={{paddingTop:56, paddingBottom:32}}>
          <div className="container">
            <div className="grid-4">
              {[
                ["4", "Mobile money networks", "M-Pesa, Mixx by Yas, Airtel, HaloPesa"],
                ["1", "Unified API", "One integration for every network"],
                ["2%", "Mobile money fee", "Card payments at 5%. No hidden costs."],
                ["24/7", "Real-time processing", "Live status updates and webhooks"],
              ].map(([v,l,d]) => (
                <div key={l as string} className="card" style={{padding:24}}>
                  <div style={{fontSize:34, fontWeight:800, color:"var(--brand)", marginBottom:8, letterSpacing:"-0.02em"}}>{v as string}</div>
                  <div style={{fontWeight:700, marginBottom:6}}>{l as string}</div>
                  <div className="muted" style={{fontSize:14, lineHeight:1.7}}>{d as string}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRODUCTS */}
        <section className="section" id="products">
          <div className="container">
            <div className="section-label">Products</div>
            <div style={{display:"flex", justifyContent:"space-between", gap:24, alignItems:"flex-end", flexWrap:"wrap", marginBottom:10}}>
              <h2 className="section-title" style={{marginBottom:0}}>One platform.<br />Every way to get paid.</h2>
              <p className="section-lead" style={{marginBottom:0, maxWidth:420}}>Start with a payment link today and grow into a full API integration tomorrow.</p>
            </div>
            <div className="grid-3" style={{marginTop:34}}>
              {[
                ["Mobile Money Collections","Request a USSD push to your customer's phone and get paid in seconds on every major network.","/services#collections","Collect"],
                ["Payment Links","Create a shareable checkout link and get paid on WhatsApp, Instagram, SMS, or email — no website needed.","/services#payment-links","Share"],
                ["Payouts & Settlements","Send money to mobile wallets or bank accounts. Move your balance whenever your business needs it.","/services#payouts","Pay out"],
                ["Payments API","A clean REST API with secure keys, idempotent requests, and signed webhooks your developers will love.","/docs","Build"],
                ["Merchant Dashboard","Track balances, transactions, payment links, and API keys in one clear, real-time view.","/services#dashboard","Manage"],
                ["Verification & Security","Every merchant is verified before going live. Sensitive data is protected and every action is auditable.","/services#security","Protect"],
              ].map(([title, desc, href, tag]) => (
                <Link key={title as string} href={href as string} className="card" style={{display:"block", transition:"transform .18s, border-color .18s"}}>
                  <div style={{display:"inline-flex", padding:"6px 10px", borderRadius:8, background:"#133a31", color:"#7ee7c0", fontSize:12, fontWeight:700, marginBottom:16}}>{tag as string}</div>
                  <h3 style={{margin:"0 0 10px", fontSize:22, fontWeight:700, letterSpacing:"-0.01em"}}>{title as string}</h3>
                  <p className="muted" style={{margin:0, lineHeight:1.75, fontSize:15}}>{desc as string}</p>
                  <div style={{marginTop:18, color:"var(--brand)", fontWeight:700, fontSize:14}}>Learn more →</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SOLUTIONS */}
        <section className="section" id="solutions" style={{background:"#081614", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)"}}>
          <div className="container">
            <div className="section-label">Solutions</div>
            <h2 className="section-title">Built for how Tanzania<br /><em>does business.</em></h2>
            <p className="section-lead">Whatever you sell and wherever your customers are, GloboPay fits the way you already work.</p>
            <div className="grid-3">
              {[
                ["Retail & E-commerce","Accept payments at checkout, in-store, or on delivery with instant confirmation."],
                ["Schools & Education","Collect tuition, exam, and activity fees without queues or cash handling."],
                ["Restaurants & Hospitality","Take booking deposits and counter payments from locals and visitors alike."],
                ["NGOs & Faith Groups","Receive donations and contributions from any mobile money network."],
                ["Transport & Logistics","Replace cash-on-delivery with secure mobile money at the door."],
                ["SaaS & Digital Services","Automate subscriptions and invoice collection through the API."],
              ].map(([t,d]) => (
                <div key={t} className="card" style={{padding:24, background:"#0c1f1b"}}>
                  <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>{t}</h3>
                  <p className="muted" style={{margin:0, fontSize:14, lineHeight:1.75}}>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DEVELOPERS */}
        <section className="section">
          <div className="container split-grid-right">
            <div>
              <div className="section-label">For developers</div>
              <h2 className="section-title">Integrate once.<br /><em>Accept everywhere.</em></h2>
              <p className="section-lead">A predictable REST API, idempotent requests, and signed webhooks so you can build with confidence.</p>
              <ul style={{listStyle:"none", padding:0, margin:"0 0 28px", display:"flex", flexDirection:"column", gap:12}}>
                {["RESTful API with Bearer authentication","Idempotency keys prevent double charges","HMAC-SHA256 signed webhooks","Clear transaction status and logs"].map(x => (
                  <li key={x} style={{display:"flex", gap:10, alignItems:"flex-start", color:"var(--muted)"}}>
                    <span style={{color:"var(--brand)", fontWeight:800, marginTop:1}}>✓</span><span>{x}</span>
                  </li>
                ))}
              </ul>
              <div style={{display:"flex", gap:12, flexWrap:"wrap"}}>
                <Link href="/docs" className="btn btn-primary">Read the docs</Link>
                {dashboardHref ? <Link href={dashboardHref} className="btn btn-outline">Dashboard</Link> : <Link href="/register" className="btn btn-outline">Get API keys</Link>}
              </div>
            </div>
            <div>
              <div className="code-block">
                <div className="m"># Collect a TZS 25,000 mobile money payment</div>
                <div><span className="k">curl</span> -X POST https://globopay.co.tz/api/v1/collect \</div>
                <div>{"  "}-H <span className="s">&quot;Authorization: Bearer gp_live_••••••••&quot;</span> \</div>
                <div>{"  "}-H <span className="s">&quot;Idempotency-Key: order-1042&quot;</span> \</div>
                <div>{"  "}-H <span className="s">&quot;Content-Type: application/json&quot;</span> \</div>
                <div>{"  "}-d <span className="s">&apos;{'{'}</span></div>
                <div><span className="s">{`    "amount": 25000,`}</span></div>
                <div><span className="s">{`    "phone": "255712345678",`}</span></div>
                <div><span className="s">{`    "customer_name": "Asha Juma",`}</span></div>
                <div><span className="s">{`    "merchant_reference": "order-1042"`}</span></div>
                <div><span className="s">{"  }'}"}</span></div>
                <br />
                <div className="m"># Response</div>
                <div>{"{"}</div>
                <div>{`  `}<span className="p">&quot;status&quot;</span>: <span className="s">&quot;success&quot;</span>,</div>
                <div>{`  `}<span className="p">&quot;data&quot;</span>: {"{"}</div>
                <div>{`    `}<span className="p">&quot;reference&quot;</span>: <span className="s">&quot;GP-20261209-A1B2C3&quot;</span>,</div>
                <div>{`    `}<span className="p">&quot;status&quot;</span>: <span className="s">&quot;pending&quot;</span>,</div>
                <div>{`    `}<span className="p">&quot;amount&quot;</span>: 25000,</div>
                <div>{`    `}<span className="p">&quot;fee&quot;</span>: 500,</div>
                <div>{`    `}<span className="p">&quot;net_amount&quot;</span>: 24500,</div>
                <div>{`    `}<span className="p">&quot;currency&quot;</span>: <span className="s">&quot;TZS&quot;</span></div>
                <div>{"  }"}</div>
                <div>{"}"}</div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="section" style={{background:"#081614", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)"}}>
          <div className="container">
            <div className="section-label">How it works</div>
            <h2 className="section-title">From sign-up to<br />your first payment.</h2>
            <div className="grid-4" style={{marginTop:30}}>
              {[
                ["01","Create your account","Register with your business details in a few minutes."],
                ["02","Submit for verification","Share your NIDA, TIN, and business info so we can verify your account."],
                ["03","Get approved","Our team reviews your application and activates your merchant account."],
                ["04","Collect & withdraw","Generate API keys, accept payments, and withdraw your balance anytime."],
              ].map(([n,t,d]) => (
                <div key={n} style={{padding:"10px 6px"}}>
                  <div style={{fontSize:13, fontWeight:800, color:"var(--brand)", marginBottom:14, letterSpacing:".1em"}}>{n}</div>
                  <h3 style={{margin:"0 0 10px", fontSize:20, fontWeight:700}}>{t}</h3>
                  <p className="muted" style={{margin:0, fontSize:14, lineHeight:1.75}}>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRICING TEASER */}
        <section className="section">
          <div className="container split-grid">
            <div>
              <div className="section-label">Pricing</div>
              <h2 className="section-title">Simple, transparent<br /><em>pricing.</em></h2>
              <p className="section-lead">Pay only when you get paid. No setup fees, no monthly fees, no surprises.</p>
              <Link href="/services#pricing" className="btn btn-outline">See full pricing</Link>
            </div>
            <div className="card" style={{padding:32}}>
              <div style={{fontSize:13, color:"var(--muted)", fontWeight:700, textTransform:"uppercase", letterSpacing:".08em", marginBottom:10}}>Pay as you go</div>
              <div style={{display:"flex", alignItems:"baseline", gap:10, marginBottom:6}}>
                <span style={{fontSize:52, fontWeight:800, color:"var(--brand)", letterSpacing:"-0.03em"}}>2%</span>
                <span className="muted">per successful mobile money payment</span>
              </div>
              <div style={{margin:"18px 0", padding:"16px 0", borderTop:"1px solid var(--line)", borderBottom:"1px solid var(--line)", display:"flex", alignItems:"baseline", gap:10}}>
                <span style={{fontSize:28, fontWeight:800}}>5%</span>
                <span className="muted">per successful Visa / Mastercard payment</span>
              </div>
              <ul style={{listStyle:"none", padding:0, margin:0, display:"grid", gap:10}}>
                {["No setup or monthly fees","Unlimited payment links","Full API & signed webhooks","Real-time dashboard & reports"].map(x => (
                  <li key={x} style={{display:"flex", gap:10, color:"var(--muted)", fontSize:14}}><span style={{color:"var(--brand)"}}>✓</span>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section style={{padding:"40px 0 88px"}}>
          <div className="container">
            <div className="cta-banner" style={{background:"linear-gradient(135deg,#123d33,#0c2621)", border:"1px solid #245c4d", borderRadius:24, display:"flex", justifyContent:"space-between", alignItems:"center", gap:28, flexWrap:"wrap"}}>
              <div>
                <h2 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(28px,4vw,44px)", margin:"0 0 12px", fontWeight:600, letterSpacing:"-0.02em"}}>Ready to grow with GloboPay?</h2>
                <p className="muted" style={{margin:0, fontSize:17, maxWidth:560, lineHeight:1.75}}>Join businesses across Tanzania using GloboPay to collect, manage, and move their money.</p>
              </div>
              <div style={{display:"flex", gap:12, flexWrap:"wrap"}}>
                {dashboardHref ? <Link href={dashboardHref} className="btn btn-primary">Dashboard</Link> : <Link href="/register" className="btn btn-primary">Open an account</Link>}
                <Link href="/contact" className="btn btn-outline">Talk to sales</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
