import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";
import PayoutForm from "./payout-form";

function StatusPill({ status }: { status: string }) {
  const map: Record<string,string> = { success:"green", paid:"green", pending:"yellow", processing:"yellow", failed:"red" };
  return <span className={`pill ${map[status] || "gray"}`}>{status}</span>;
}

export default async function PayoutsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const payouts = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND type='payout' ORDER BY created_at DESC LIMIT 100").all(user.id)) as any[];

  const bal = (await db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount + fee ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status='success' AND type='fee' THEN amount ELSE 0 END),0) as available
     FROM transactions WHERE user_id=?`
  ).get(user.id)) as any;
  const balance = Number(bal?.available || 0);

  const settingsRows = (await db.prepare("SELECT key,value FROM settings WHERE key IN ('payout_fee_percent','payout_fee_flat')").all()) as any[];
  const s: Record<string,number> = { payout_fee_percent: 2, payout_fee_flat: 0 };
  for (const r of settingsRows) s[r.key] = Number(r.value || 0);

  const full = (await db.prepare("SELECT payout_phone, phone FROM users WHERE id=?").get(user.id)) as any;

  return (
    <div>
      <div style={{marginBottom:22}}>
        <h1 style={{fontSize:28, fontWeight:800, margin:"0 0 6px", letterSpacing:"-0.02em"}}>Payouts</h1>
        <p className="muted" style={{margin:0}}>Send money to mobile wallets from your GloboPay balance. OTP confirmation is required.</p>
      </div>

      <div className="grid-2" style={{marginBottom:24}}>
        <PayoutForm defaultPhone={full?.payout_phone || full?.phone || ""} balance={balance} feePercent={s.payout_fee_percent} feeFlat={s.payout_fee_flat} />
        <div className="card">
          <h3 style={{margin:"0 0 10px", fontSize:18, fontWeight:700}}>Payout info</h3>
          <p className="muted" style={{fontSize:14, lineHeight:1.8, margin:"0 0 14px"}}>
            Payouts are sent to the mobile money number you specify. For security, we send a one-time password (OTP) to your registered phone number before processing.
          </p>
          <div style={{display:"grid", gap:10, fontSize:14}}>
            <div style={{display:"flex", justifyContent:"space-between", gap:12, padding:"10px 0", borderBottom:"1px solid var(--line)"}}><span className="muted">Available balance</span><span style={{fontWeight:700}}>TZS {balance.toLocaleString()}</span></div>
            <div style={{display:"flex", justifyContent:"space-between", gap:12, padding:"10px 0", borderBottom:"1px solid var(--line)"}}><span className="muted">Payout fee</span><span>{s.payout_fee_percent}% {s.payout_fee_flat ? `+ TZS ${s.payout_fee_flat.toLocaleString()}` : ""}</span></div>
            <div style={{display:"flex", justifyContent:"space-between", gap:12, padding:"10px 0", borderBottom:"1px solid var(--line)"}}><span className="muted">Registered OTP phone</span><span>{user.phone}</span></div>
            <div style={{display:"flex", justifyContent:"space-between", gap:12, padding:"10px 0", borderBottom:"1px solid var(--line)"}}><span className="muted">Default payout phone</span><span>{full?.payout_phone || <span className="muted">Not set (set in Settings)</span>}</span></div>
          </div>
          <p className="muted" style={{fontSize:13, lineHeight:1.7, margin:"16px 0 0"}}>You can change your payout phone in <a href="/dashboard/settings" style={{color:"var(--brand)"}}>Settings</a>.</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Payout history</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Reference</th><th>Recipient</th><th>Amount</th><th>Fee</th><th>Total deducted</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {payouts.length === 0 ? (
                <tr><td colSpan={7} className="muted" style={{padding:"28px 12px", textAlign:"center"}}>No payouts yet.</td></tr>
              ) : payouts.map(t => (
                <tr key={t.id}>
                  <td style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>{t.reference}</td>
                  <td>{t.customer_name || "—"}<div className="muted" style={{fontSize:12}}>{t.phone || ""}</div></td>
                  <td>TZS {Number(t.amount).toLocaleString()}</td>
                  <td className="muted">TZS {Number(t.fee).toLocaleString()}</td>
                  <td style={{color:"#fca5a5"}}>TZS {(Number(t.amount) + Number(t.fee)).toLocaleString()}</td>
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
