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

function fmtDate(v: string) {
  return new Date(v).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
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
      <div className="dash-page-head">
        <div style={{ minWidth: 0 }}>
          <p className="muted" style={{ margin: "0 0 4px", fontSize: 14 }}>Welcome back</p>
          <h1 className="dash-title" style={{ margin: 0 }}>{user.business_name || user.name}</h1>
        </div>
        <Link href="/dashboard/transactions" className="btn btn-outline btn-sm dash-head-btn">View all transactions</Link>
      </div>

      {user.status === "pending" && (
        <div style={{ background:"#3a2f12", border:"1px solid #6b5620", color:"#fcd34d", padding:"14px 16px", borderRadius:12, marginBottom:20, lineHeight:1.65, fontSize:14 }}>
          <strong>Your account is pending approval.</strong> You can explore the dashboard, but API keys and live collections will be available after the GloboPay team verifies your business details.
        </div>
      )}
      {user.status === "suspended" && (
        <div className="form-error" style={{ marginBottom: 20 }}>
          <strong>Your account is suspended.</strong> Please contact support for assistance.
        </div>
      )}

      <div className="dash-stats">
        <BalanceCard balance={bal.available} />
        <div className="card dash-stat-card">
          <div className="stat-label">Total volume</div>
          <div className="stat-value dash-stat-value"><span className="dash-currency">TZS</span>{Number(stats.volume || 0).toLocaleString()}</div>
          <div className="muted dash-stat-sub">Gross collections</div>
        </div>
        <div className="card dash-stat-card">
          <div className="stat-label">Successful</div>
          <div className="stat-value dash-stat-value">{Number(stats.success_count || 0).toLocaleString()}</div>
          <div className="muted dash-stat-sub">Completed collections</div>
        </div>
        <div className="card dash-stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value dash-stat-value">{Number(stats.pending_count || 0).toLocaleString()}</div>
          <div className="muted dash-stat-sub">Awaiting confirmation</div>
        </div>
      </div>

      <div className="grid-2 dash-lower-grid">
        <div className="card">
          <h3 className="dash-card-title">Collect a payment</h3>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.65, margin: "0 0 14px" }}>Use the API to send a USSD push to your customer&apos;s phone. Here&apos;s a quick example:</p>
          <div className="code-block dash-code">
            <div><span className="k">POST</span> /api/v1/collect</div>
            <div className="m">{"{ \"amount\": 5000, \"phone\": \"2557...\", \"customer_name\": \"Asha\" }"}</div>
          </div>
          <Link href="/docs" className="dash-inline-link">Read API docs &rarr;</Link>
        </div>
        <div className="card">
          <h3 className="dash-card-title">Your account status</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
            <Row label="Merchant" value={user.business_name || user.name} />
            <Row label="Email" value={user.email} />
            <Row label="Approval status" value={<StatusPill status={user.status} />} />
            <Row label="API access" value={user.status === "approved" ? <span style={{ color: "#6ee7b7" }}>Enabled</span> : <span className="muted">Available after approval</span>} />
          </div>
          {user.status === "approved" && <Link href="/dashboard/developers" className="btn btn-primary btn-sm" style={{ marginTop: 16 }}>Manage API keys</Link>}
        </div>
      </div>

      <div className="card dash-list-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <h3 className="dash-card-title" style={{ margin: 0 }}>Recent transactions</h3>
          <Link href="/dashboard/transactions" style={{ color: "var(--brand)", fontSize: 14, fontWeight: 600, flexShrink: 0 }}>See all</Link>
        </div>

        {txs.length === 0 ? (
          <div className="muted dash-empty">No transactions yet. Once you start collecting payments, they will appear here.</div>
        ) : (
          <>
            <div className="dash-mobile-list">
              {txs.map((t) => {
                const isPayout = t.type === "payout";
                return (
                  <div key={t.id} className="dash-m-card">
                    <div className="dash-m-row">
                      <span className="dash-m-title">{t.customer_name || t.phone || (isPayout ? "Payout" : "Collection")}</span>
                      <StatusPill status={t.status} />
                    </div>
                    <div className="dash-m-row" style={{ marginTop: 8 }}>
                      <span className="dash-m-amount">
                        <span style={{ color: isPayout ? "#fca5a5" : "#6ee7b7" }}>{isPayout ? "-" : "+"} TZS </span>
                        {Number(isPayout ? Number(t.amount) + Number(t.fee) : t.net_amount).toLocaleString()}
                      </span>
                      <span className="dash-m-muted">{fmtDate(t.created_at)}</span>
                    </div>
                    <div className="dash-m-sub">
                      <span className="dash-mono">{t.reference}</span>
                      <span>{t.phone || t.type}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="table-wrap dash-table">
              <table>
                <thead><tr><th>Reference</th><th>Customer</th><th>Amount</th><th>Fee</th><th>Net</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id}>
                      <td className="dash-mono">{t.reference}</td>
                      <td>{t.customer_name || t.phone || "-"}<div className="muted" style={{ fontSize: 12 }}>{t.phone || ""}</div></td>
                      <td style={{ whiteSpace: "nowrap" }}>TZS {Number(t.amount).toLocaleString()}</td>
                      <td className="muted" style={{ whiteSpace: "nowrap" }}>TZS {Number(t.fee).toLocaleString()}</td>
                      <td style={{ color: "#a7f3d0", whiteSpace: "nowrap" }}>TZS {Number(t.net_amount).toLocaleString()}</td>
                      <td><StatusPill status={t.status} /></td>
                      <td className="muted" style={{ fontSize: 12, whiteSpace: "nowrap" }}>{fmtDate(t.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)", fontSize: 14 }}>
      <span className="muted" style={{ flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: "right", minWidth: 0, overflowWrap: "anywhere" }}>{value}</span>
    </div>
  );
}
