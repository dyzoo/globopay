import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";
import { getBalance } from "@/lib/fees";
import { BalanceCard } from "./balance-card";

function StatusPill({ status }: { status: string }) {
  const map: Record<string,string> = { success:"green", paid:"green", approved:"green", pending:"yellow", processing:"yellow", failed:"red", cancelled:"gray", expired:"gray", suspended:"red" };
  return <span className={`pill ${map[status] || "gray"}`}>{status}</span>;
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");

  const db = await getDb();
  const txs = (await db.prepare(
    `SELECT id,reference,type,channel,amount,fee,net_amount,status,phone,customer_name,created_at FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 8`
  ).all(user.id)) as { id: string; reference: string; type: string; channel: string; amount: number; fee: number; net_amount: number; status: string; phone: string | null; customer_name: string | null; created_at: string }[];

  const bal = await getBalance(user.id);
  const stats = (await db.prepare(
    `SELECT
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN amount ELSE 0 END),0) as volume,
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN 1 ELSE 0 END),0) as success_count,
      COALESCE(SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END),0) as pending_count
     FROM transactions WHERE user_id=?`
  ).get(user.id)) as { volume: number; success_count: number; pending_count: number };

  return (
    <div>
      <div style={{display:"flex", justifyContent:"space-between", gap:16, alignItems:"flex-start", flexWrap:"wrap", marginBottom:28}}>
        <div>
          <p className="muted" style={{margin:"0 0 6px", fontSize:14}}>Welcome back</p>
          <h1 style={{fontSize:30, fontWeight:800, margin:0, letterSpacing:"-0.02em"}}>{user.business_name || user.name}</h1>
        </div>
        <div style={{display:"flex", gap:10}}>
          <Link href="/dashboard/transactions" className="btn btn-outline btn-sm">View all transactions</Link>
        </div>
      </div>

      {user.status === "pending" && (
        <div style={{background:"#3a2f12", border:"1px solid #6b5620", color:"#fcd34d", padding:"16px 18px", borderRadius:12, marginBottom:22, lineHeight:1.7}}>
          <strong>Your account is pending approval.</strong> You can explore the dashboard, but API keys and live collections will be available after the GloboPay team verifies your business details.
        </div>
      )}
      {user.status === "suspended" && (
        <div className="form-error" style={{marginBottom:22}}>
          <strong>Your account is suspended.</strong> Please contact support for assistance.
        </div>
      )}

      <div className="grid-4" style={{marginBottom:26}}>
        <BalanceCard balance={bal.available} />
        <div className="card"><div className="stat-label">Total volume</div><div className="stat-value">TZS {Number(stats.volume||0).toLocaleString()}</div><div className="muted" style={{fontSize:12, marginTop:8}}>Gross successful collections</div></div>
        <div className="card"><div className="stat-label">Successful payments</div><div className="stat-value">{Number(stats.success_count||0).toLocaleString()}</div><div className="muted" style={{fontSize:12, marginTop:8}}>Completed collections</div></div>
        <div className="card"><div className="stat-label">Pending</div><div className="stat-value">{Number(stats.pending_count||0).toLocaleString()}</div><div className="muted" style={{fontSize:12, marginTop:8}}>Awaiting confirmation</div></div>
      </div>

      <div className="grid-2" style={{marginBottom:26}}>
        <div className="card">
          <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Collect a payment</h3>
          <p className="muted" style={{fontSize:14, lineHeight:1.7, margin:"0 0 16px"}}>Use the API to send a USSD push to your customer&apos;s phone. Here&apos;s a quick example:</p>
          <div className="code-block" style={{fontSize:12}}>
            <div><span className="k">POST</span> /api/v1/collect</div>
            <div className="m">{"{ \"amount\": 5000, \"phone\": \"2557...\", \"customer_name\": \"Asha\" }"}</div>
          </div>
          <Link href="/docs" style={{display:"inline-block", marginTop:14, color:"var(--brand)", fontWeight:700, fontSize:14}}>Read API docs </Link>
        </div>
        <div className="card">
          <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Your account status</h3>
          <div style={{display:"flex", flexDirection:"column", gap:12, marginTop:16}}>
            <Row label="Merchant" value={user.business_name || user.name} />
            <Row label="Email" value={user.email} />
            <Row label="Approval status" value={<StatusPill status={user.status} />} />
            <Row label="API access" value={user.status === "approved" ? <span style={{color:"#6ee7b7"}}>Enabled</span> : <span className="muted">Available after approval</span>} />
          </div>
          {user.status === "approved" && <Link href="/dashboard/developers" className="btn btn-primary btn-sm" style={{marginTop:18}}>Manage API keys</Link>}
        </div>
      </div>

      <div className="card">
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, marginBottom:8, flexWrap:"wrap"}}>
          <h3 style={{margin:0, fontSize:18, fontWeight:700}}>Recent transactions</h3>
          <Link href="/dashboard/transactions" style={{color:"var(--brand)", fontSize:14, fontWeight:600}}>See all</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Reference</th><th>Customer</th><th>Amount</th><th>Fee</th><th>Net</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {txs.length === 0 ? (
                <tr><td colSpan={7} className="muted" style={{padding:"28px 12px", textAlign:"center"}}>No transactions yet. Once you start collecting payments, they will appear here.</td></tr>
              ) : txs.map(t => (
                <tr key={t.id}>
                  <td style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>{t.reference}</td>
                  <td>{t.customer_name || t.phone || "-"}<div className="muted" style={{fontSize:12}}>{t.phone || ""}</div></td>
                  <td>TZS {Number(t.amount).toLocaleString()}</td>
                  <td className="muted">TZS {Number(t.fee).toLocaleString()}</td>
                  <td style={{color:"#a7f3d0"}}>TZS {Number(t.net_amount).toLocaleString()}</td>
                  <td><StatusPill status={t.status} /></td>
                  <td className="muted" style={{fontSize:12}}>{new Date(t.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{display:"flex", justifyContent:"space-between", gap:16, padding:"10px 0", borderBottom:"1px solid var(--line)", fontSize:14}}>
      <span className="muted">{label}</span>
      <span style={{fontWeight:600, textAlign:"right"}}>{value}</span>
    </div>
  );
}
