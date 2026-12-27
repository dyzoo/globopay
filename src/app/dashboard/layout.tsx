import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";

const nav = [
  ["Overview","/dashboard","◻"],
  ["Transactions","/dashboard/transactions","↔"],
  ["Payment Links","/dashboard/links","🔗"],
  ["Payouts","/dashboard/payouts","↑"],
  ["Developers","/dashboard/developers","</>"],
  ["Settings","/dashboard/settings","⚙"],
] as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <Link href="/" className="nav-logo" style={{display:"inline-flex", alignItems:"center", marginBottom:28, padding:"0 6px"}}>
          <Logo size={150} variant="dark" />
        </Link>

        <div className="dash-profile" style={{padding:"14px 12px", marginBottom:18, background:"#0f211d", border:"1px solid var(--line)", borderRadius:12}}>
          <div style={{fontSize:14, fontWeight:700, marginBottom:2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{user.business_name || user.name}</div>
          <div className="muted" style={{fontSize:12, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{user.email}</div>
          <div style={{marginTop:10}}>
            <span className={`pill ${user.status === "approved" ? "green" : user.status === "suspended" ? "red" : "yellow"}`}>{user.status}</span>
          </div>
        </div>

        <nav className="dash-nav">
          {nav.map(([label, href, icon]) => (
            <Link key={href} href={href} className="dash-link">
              <span style={{width:20, textAlign:"center", color:"var(--muted)", fontSize:13}}>{icon}</span>
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="dash-extras" style={{marginTop:28, paddingTop:18, borderTop:"1px solid var(--line)", display:"flex", flexDirection:"column", gap:8}}>
          <Link href="/docs" className="muted" style={{fontSize:13, padding:"8px 12px"}}>API docs ↗</Link>
          <form action="/api/auth/logout" method="POST">
            <button type="submit" className="muted" style={{fontSize:13, padding:"8px 12px", width:"100%", textAlign:"left", cursor:"pointer"}}>Sign out</button>
          </form>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-header">
          <div className="muted" style={{fontSize:14}}>Merchant dashboard</div>
          <div style={{display:"flex", alignItems:"center", gap:12}}>
            <span className="muted" style={{fontSize:13}}>{user.name}</span>
            <div style={{width:34, height:34, borderRadius:999, background:"#1a4a3f", color:"#7ee7c0", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13}}>
              {user.name.split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase()}
            </div>
          </div>
        </header>
        <main className="dash-content">
          {children}
        </main>
      </div>
    </div>
  );
}
