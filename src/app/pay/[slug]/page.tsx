import { notFound } from "next/navigation";
import getDb from "@/lib/db";
import Link from "next/link";
import { Logo } from "@/components/logo";
import PayForm from "./pay-form";


export default async function PayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await getDb();
  const link = (await db.prepare(
    `SELECT l.*, u.business_name, u.name as merchant_name, u.status as merchant_status
     FROM payment_links l JOIN users u ON u.id=l.user_id WHERE l.slug=?`
  ).get(slug)) as { title: string; description: string | null; amount: number | null; currency: string; slug: string; active: number; business_name: string | null; merchant_status: string; merchant_name: string | null } | undefined;

  if (!link || !link.active || link.merchant_status !== "approved") notFound();

  return (
    <main style={{minHeight:"100vh", display:"grid", placeItems:"center", padding:24, background:"radial-gradient(ellipse 60% 50% at 50% 0%, #163d33 0%, var(--bg) 70%)"}}>
      <div style={{width:"100%", maxWidth:520}}>
        <div style={{textAlign:"center", marginBottom:24}}>
          <Link href="/" style={{display:"inline-flex", alignItems:"center", marginBottom:18}}>
            <Logo size={170} variant="dark" />
          </Link>
          <p className="muted" style={{margin:0, fontSize:14}}>Secure payment to</p>
          <h1 style={{fontSize:28, fontWeight:800, margin:"6px 0 0", letterSpacing:"-0.02em"}}>{link.business_name || link.merchant_name}</h1>
        </div>
        <div className="card" style={{padding:28}}>
          <div style={{marginBottom:20, paddingBottom:18, borderBottom:"1px solid var(--line)"}}>
            <div style={{fontSize:18, fontWeight:700, marginBottom:4}}>{link.title}</div>
            {link.description && <div className="muted" style={{fontSize:14, lineHeight:1.7}}>{link.description}</div>}
            {link.amount ? (
              <div style={{marginTop:14, fontSize:30, fontWeight:800, color:"var(--brand)"}}>TZS {Number(link.amount).toLocaleString()}</div>
            ) : (
              <div className="muted" style={{marginTop:10, fontSize:14}}>Enter the amount you want to pay.</div>
            )}
          </div>
          <PayForm slug={link.slug} fixedAmount={link.amount ? Number(link.amount) : null} />
        </div>
        <p className="muted" style={{textAlign:"center", fontSize:12, marginTop:18, lineHeight:1.7}}>
          Powered by GloboPay. You will receive a USSD prompt on your phone to confirm payment.
        </p>
      </div>
    </main>
  );
}

