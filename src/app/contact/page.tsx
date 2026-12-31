import { Nav, Footer } from "@/components/site";
import ContactForm from "./contact-form";

export default function ContactPage() {
  return (
    <>
      <Nav />
      <main>
        <section style={{padding:"72px 0 56px"}}>
          <div className="container">
            <div className="split-grid">
              <div>
                <p className="section-label">Contact us</p>
                <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:"clamp(36px,5vw,56px)", margin:"0 0 18px", fontWeight:600, letterSpacing:"-0.02em"}}>Let&apos;s talk.</h1>
                <p className="section-lead">Have a question about GloboPay, need help with integration, or want volume pricing? We&apos;re here to help.</p>

                <div style={{display:"grid", gap:18, marginTop:28}}>
                  <div className="card" style={{padding:20}}>
                    <div style={{fontWeight:700, marginBottom:6}}>Sales & partnerships</div>
                    <div className="muted" style={{fontSize:14, lineHeight:1.8}}>For onboarding, volume pricing, and partnership inquiries.</div>
                    <div style={{marginTop:10, color:"var(--brand)", fontWeight:600}}>sales@globopay.co.tz</div>
                  </div>
                  <div className="card" style={{padding:20}}>
                    <div style={{fontWeight:700, marginBottom:6}}>Support</div>
                    <div className="muted" style={{fontSize:14, lineHeight:1.8}}>For account help, transaction questions, and technical support.</div>
                    <div style={{marginTop:10, color:"var(--brand)", fontWeight:600}}>support@globopay.co.tz</div>
                  </div>
                  <div className="card" style={{padding:20}}>
                    <div style={{fontWeight:700, marginBottom:6}}>Office</div>
                    <div className="muted" style={{fontSize:14, lineHeight:1.8}}>Dar es Salaam, Tanzania<br />Mon - Fri, 9:00 AM - 5:00 PM EAT</div>
                  </div>
                </div>
              </div>

              <div className="card" style={{padding:30}}>
                <h2 style={{fontSize:22, fontWeight:800, margin:"0 0 6px"}}>Send us a message</h2>
                <p className="muted" style={{fontSize:14, margin:"0 0 20px"}}>We usually respond within one business day.</p>
                <ContactForm />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

