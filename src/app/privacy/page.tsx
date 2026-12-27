import { Nav, Footer } from "@/components/site";

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main className="section">
        <div className="container" style={{maxWidth:860}}>
          <p className="section-label">Legal</p>
          <h1 style={{fontFamily:"var(--font-display), ui-serif, Georgia, serif", fontSize:48, margin:"0 0 16px", fontWeight:600}}>Privacy Policy</h1>
          <p className="muted" style={{marginBottom:28}}>Last updated: December 2026</p>
          <div className="card" style={{padding:32, lineHeight:1.9, color:"#d6e7e1"}}>
            <p>GloboPay respects your privacy. This policy explains how we collect, use, and protect your information.</p>
            <h3>Information we collect</h3>
            <p className="muted">Account details (name, email, phone), business details (business name, TIN, BRELA, NIDA, address), transaction data (amounts, phone numbers, references, status), and technical data (IP address, logs, device/browser info).</p>
            <h3>How we use information</h3>
            <p className="muted">To provide and operate payment services, verify merchants (KYC), prevent fraud, process transactions, provide support, comply with legal obligations, and improve our products.</p>
            <h3>Sharing</h3>
            <p className="muted">We share data with payment providers (such as SettloPay/mobile money networks) to process transactions, and with service providers who help us operate the platform. We may disclose information when required by law. We do not sell your personal data.</p>
            <h3>Security</h3>
            <p className="muted">We use encryption, access controls, hashed secrets, and audit practices to protect data. No system is perfectly secure; you are responsible for protecting your credentials and API keys.</p>
            <h3>Data retention</h3>
            <p className="muted">We retain data as needed to provide services and meet legal, tax, and regulatory obligations.</p>
            <h3>Your rights</h3>
            <p className="muted">You may request access to or correction of your personal data by contacting support@globopay.co.tz, subject to applicable law.</p>
            <h3>Contact</h3>
            <p className="muted">GloboPay, Dar es Salaam, Tanzania. support@globopay.co.tz</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
