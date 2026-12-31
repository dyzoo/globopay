import { Nav, Footer } from "@/components/site";

export default function TermsPage() {
  return (
    <>
      <Nav />
      <main className="section">
        <div className="container" style={{maxWidth:860}}>
          <p className="section-label">Legal</p>
          <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:48, margin:"0 0 16px", fontWeight:600}}>Terms of Service</h1>
          <p className="muted" style={{marginBottom:28}}>Last updated: December 2026</p>
          <div className="card" style={{padding:32, lineHeight:1.9, color:"#d6e7e1"}}>
            <p>These Terms govern your use of GloboPay payment services, dashboard, and APIs. By creating an account or using GloboPay, you agree to these Terms.</p>
            <h3>1. Eligibility & KYC</h3>
            <p className="muted">You must provide accurate business and identity information. We may require NIDA, TIN, BRELA, and other documents to verify your business before enabling live payments and API access. We may approve, suspend, or decline accounts at our discretion to comply with law and risk requirements.</p>
            <h3>2. Your account</h3>
            <p className="muted">You are responsible for safeguarding your login credentials and API keys. Notify us immediately of unauthorized access. You must not share secret keys or use the service for unlawful activities.</p>
            <h3>3. Payments & fees</h3>
            <p className="muted">Fees are disclosed on our pricing page. Collection fees are deducted from successful payments. Payout fees apply per disbursement. We may update pricing with notice. You are responsible for taxes related to your business.</p>
            <h3>4. Prohibited use</h3>
            <p className="muted">You may not use GloboPay for fraud, money laundering, sanctions evasion, illegal goods/services, or any activity that violates applicable laws or network rules.</p>
            <h3>5. API & webhooks</h3>
            <p className="muted">You must verify webhook signatures and confirm transaction status before fulfilling orders. We provide the API on an &quot;as available&quot; basis and may rate-limit or suspend access for abuse or security.</p>
            <h3>6. Liability</h3>
            <p className="muted">To the maximum extent permitted by law, GloboPay is not liable for indirect or consequential damages. Our total liability is limited to fees you paid to us in the 3 months preceding the claim.</p>
            <h3>7. Changes</h3>
            <p className="muted">We may update these Terms. Continued use after changes means you accept the updated Terms.</p>
            <h3>8. Contact</h3>
            <p className="muted">Questions? Contact support@globopay.co.tz.</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
