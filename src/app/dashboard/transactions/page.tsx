import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";

function StatusPill({ status }: { status: string }) {
  const map: Record<string,string> = { success:"green", paid:"green", pending:"yellow", processing:"yellow", failed:"red", cancelled:"gray", expired:"gray" };
  return <span className={`pill ${map[status] || "gray"}`}>{status}</span>;
}

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; type?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const status = (sp.status || "").trim();
  const q = (sp.q || "").trim();
  const type = (sp.type || "").trim();
  const db = await getDb();

  let sql = `SELECT * FROM transactions WHERE user_id=?`;
  const args: (string | number)[] = [user.id];
  if (status) { sql += ` AND status=?`; args.push(status); }
  if (type) { sql += ` AND type=?`; args.push(type); }
  if (q) { sql += ` AND (reference ILIKE ? OR merchant_reference ILIKE ? OR phone ILIKE ? OR customer_name ILIKE ?)`; const like = `%${q}%`; args.push(like,like,like,like); }
  sql += ` ORDER BY created_at DESC LIMIT 300`;

  const txs = (await db.prepare(sql).all(...args)) as { id: string; reference: string; merchant_reference: string | null; type: string; amount: number; fee: number; net_amount: number; status: string; phone: string | null; customer_name: string | null; created_at: string }[];

  return (
    <div>
      <div style={{display:"flex", justifyContent:"space-between", gap:16, alignItems:"flex-start", flexWrap:"wrap", marginBottom:22}}>
        <div>
          <h1 style={{fontSize:28, fontWeight:800, margin:"0 0 6px", letterSpacing:"-0.02em"}}>Transactions</h1>
          <p className="muted" style={{margin:0}}>All collections, payouts, and fees for your account.</p>
        </div>
        <div className="muted" style={{fontSize:13}}>{txs.length} record(s)</div>
      </div>

      <div className="card" style={{marginBottom:18, padding:18}}>
        <form className="filter-form" style={{display:"flex", gap:12, flexWrap:"wrap", alignItems:"end"}}>
          <div style={{flex:"1 1 220px"}}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" defaultValue={q} placeholder="Reference, phone, customer..." />
          </div>
          <div style={{width:180}}>
            <label htmlFor="type">Type</label>
            <select id="type" name="type" defaultValue={type}>
              <option value="">All types</option>
              <option value="collection">Collection</option>
              <option value="payout">Payout</option>
              <option value="fee">Fee</option>
            </select>
          </div>
          <div style={{width:180}}>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={status}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <button className="btn btn-primary btn-sm" type="submit">Filter</button>
          { (q || status || type) && <a className="btn btn-ghost btn-sm" href="/dashboard/transactions">Clear</a> }
        </form>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th><th>Type</th><th>Customer / Recipient</th><th>Amount</th><th>Fee</th><th>Net / Deducted</th><th>Status</th><th>Date</th>
              </tr>
            </thead>
            <tbody>
              {txs.length === 0 ? (
                <tr><td colSpan={8} className="muted" style={{padding:"30px 12px", textAlign:"center"}}>No transactions found.</td></tr>
              ) : txs.map(t => {
                const isPayout = t.type === "payout";
                const isFee = t.type === "fee";
                return (
                  <tr key={t.id}>
                    <td>
                      <div style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>{t.reference}</div>
                      {t.merchant_reference && <div className="muted" style={{fontSize:11}}>{t.merchant_reference}</div>}
                    </td>
                    <td style={{textTransform:"capitalize"}}>
                      <span className={`pill ${isPayout ? "yellow" : isFee ? "gray" : "green"}`} style={{fontSize:11}}>{t.type}</span>
                    </td>
                    <td>{t.customer_name || "-"}<div className="muted" style={{fontSize:12}}>{t.phone || ""}</div></td>
                    <td style={{fontWeight:600}}>TZS {Number(t.amount).toLocaleString()}</td>
                    <td className="muted">TZS {Number(t.fee).toLocaleString()}</td>
                    <td style={{color: isPayout || isFee ? "#fca5a5" : "#a7f3d0", fontWeight:600}}>
                      {isPayout || isFee ? "-" : "+"} TZS {Number(isPayout ? (Number(t.amount)+Number(t.fee)) : t.net_amount).toLocaleString()}
                    </td>
                    <td><StatusPill status={t.status} /></td>
                    <td className="muted" style={{fontSize:12, whiteSpace:"nowrap"}}>{new Date(t.created_at).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
