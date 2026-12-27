import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

export async function Nav() {
  const user = await getSessionUser();
  return (
    <header style={{position:"sticky", top:0, zIndex:50, backdropFilter:"blur(14px)", background:"rgba(7,19,17,0.82)", borderBottom:"1px solid var(--line)"}}>
      <div className="container" style={{display:"flex", alignItems:"center", justifyContent:"space-between", gap:16, minHeight:68, paddingTop:10, paddingBottom:10}}>
        <Link href="/" className="nav-logo" style={{display:"inline-flex", alignItems:"center"}}>
          <Logo size={150} variant="dark" />
        </Link>
        <nav className="desktop-nav nav-links" style={{gap:22, flexWrap:"wrap"}}>
          <Link href="/services" className="muted" style={{fontSize:14, fontWeight:500}}>Products</Link>
          <Link href="/#solutions" className="muted" style={{fontSize:14, fontWeight:500}}>Solutions</Link>
          <Link href="/docs" className="muted" style={{fontSize:14, fontWeight:500}}>Developers</Link>
          <Link href="/about" className="muted" style={{fontSize:14, fontWeight:500}}>Company</Link>
          <Link href="/services#pricing" className="muted" style={{fontSize:14, fontWeight:500}}>Pricing</Link>
        </nav>
        <div className="desktop-actions" style={{gap:10}}>
          {user ? (
            <Link href={user.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-primary btn-sm">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Open an account</Link>
            </>
          )}
        </div>
        <MobileNav signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
      </div>
    </header>
  );
}

export async function Footer() {
  const user = await getSessionUser();
  const footerDevItems: [string, string][] = user
    ? [
        ["API Reference", "/docs"],
        ["Webhooks", "/docs#webhooks"],
        ["Dashboard", user.role === "admin" ? "/admin" : "/dashboard"],
      ]
    : [
        ["API Reference", "/docs"],
        ["Webhooks", "/docs#webhooks"],
        ["Get API keys", "/register"],
        ["Sign in", "/login"],
      ];
  return (
    <footer style={{borderTop:"1px solid var(--line)", background:"#06110f", padding:"64px 0 28px", marginTop:40}}>
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{marginBottom:14}}>
              <Logo size={160} variant="dark" />
            </div>
            <p className="muted" style={{fontSize:14, lineHeight:1.8, maxWidth:320, margin:"0 0 18px"}}>
              Payment infrastructure for Tanzania. Collect mobile money, send payouts, and grow your business with one reliable platform.
            </p>
            <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
              <span className="pill">KYC-verified merchants</span>
              <span className="pill">Secure by design</span>
            </div>
          </div>
          <div>
            <h4 style={{fontSize:13, fontWeight:700, margin:"0 0 14px", color:"var(--text)"}}>Products</h4>
            <FooterLinks items={[["Mobile Money Collections","/services#collections"],["Payment Links","/services#payment-links"],["Payouts","/services#payouts"],["Merchant Dashboard","/services#dashboard"],["Pricing","/services#pricing"]]} />
          </div>
          <div>
            <h4 style={{fontSize:13, fontWeight:700, margin:"0 0 14px", color:"var(--text)"}}>Solutions</h4>
            <FooterLinks items={[["Retail & E-commerce","/#solutions"],["Education","/#solutions"],["Hospitality & Travel","/#solutions"],["NGOs & Faith groups","/#solutions"]]} />
          </div>
          <div>
            <h4 style={{fontSize:13, fontWeight:700, margin:"0 0 14px", color:"var(--text)"}}>Developers</h4>
            <FooterLinks items={footerDevItems} />
          </div>
          <div>
            <h4 style={{fontSize:13, fontWeight:700, margin:"0 0 14px", color:"var(--text)"}}>Company</h4>
            <FooterLinks items={[["About GloboPay","/about"],["Contact sales","/contact"],["Support","/contact"],["Terms of Service","/terms"],["Privacy Policy","/privacy"]]} />
          </div>
        </div>
        <div style={{marginTop:40, paddingTop:22, borderTop:"1px solid var(--line)", display:"flex", justifyContent:"space-between", gap:16, flexWrap:"wrap", fontSize:13}} className="muted">
          <span>© 2026 GloboPay. All rights reserved.</span>
          <span>Tanzania · TZS · English</span>
        </div>
      </div>
    </footer>
  );
}

function FooterLinks({ items }: { items: [string,string][] }) {
  return (
    <ul style={{listStyle:"none", padding:0, margin:0, display:"flex", flexDirection:"column", gap:10}}>
      {items.map(([label, href]) => (
        <li key={label}><Link href={href} className="muted" style={{fontSize:14}}>{label}</Link></li>
      ))}
    </ul>
  );
}
