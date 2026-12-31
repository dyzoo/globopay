import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";
import PayoutForm from "./payout-form";
import { getBalance, getFeeSettings } from "@/lib/fees";

function StatusPill({ status }: { status: string }) {
  const map: Record<string,string> = { success:"green", paid:"green", pending:"yellow", processing:"yellow", failed:"red", cancelled:"gray" };
  return <span className={`pill ${map[status] || "gray"}`}>{status}</span>;
}

function fmtDate(v: string) {
  return new Date(v).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function PayoutsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const payouts = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND type='payout' ORDER BY created_at DESC LIMIT 100").all(user.id)) as { id: string; reference: string; amount: number; fee: number; status: string; phone: string | null; customer_name: string | null; created_at: string }[];

  const { available: balance } = await getBalance(user.id);
  const s = await getFeeSettings();

  const full = (await db.prepare("SELECT payout_phone, phone FROM users WHERE id=?").get(user.id)) as { payout_phone: string | null; phone: string } | undefined;

  return (
    <div>
      <div className="dash-page-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="dash-title">Payouts</h1>
          <p className="dash-subtitle">Send money to mobile wallets from your GloboPay balance. OTP confirmation is required.</p>
        </div>
      </div>

      <div className="payouts-layout">
        <div className="payouts-form">
          <PayoutForm defaultPhone={full?.payout_phone || full?.phone || ""} balance={balance} feePercent={s.payout_fee_percent} feeFlat={s.payout_fee_flat} />
        </div>

        <div className="card payouts-info">
          <h3 className="dash-card-title">Payout info</h3>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.7, margin: "0 0 14px" }}>
            Payouts are sent to the mobile money number you specify. For security, we send a one-time password (OTP) to your registered phone number before processing.
          </p>
          <div style={{ display: "grid", gap: 4, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <span className="muted" style={{ flexShrink: 0 }}>Available balance</span>
              <span style={{ fontWeight: 700, textAlign: "right" }}>TZS {balance.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <span className="muted" style={{ flexShrink: 0 }}>Payout fee</span>
              <span style={{ fontWeight: 600, textAlign: "right" }}>{s.payout_fee_percent}% {s.payout_fee_flat ? `+ TZS ${s.payout_fee_flat.toLocaleString()}` : ""}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <span className="muted" style={{ flexShrink: 0 }}>Registered OTP phone</span>
              <span style={{ textAlign: "right", overflowWrap: "anywhere" }}>{user.phone}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <span className="muted" style={{ flexShrink: 0 }}>Default payout phone</span>
              <span style={{ textAlign: "right", overflowWrap: "anywhere" }}>{full?.payout_phone || <span className="muted">Not set (set in Settings)</span>}</span>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.7, margin: "16px 0 0" }}>
            You can change your payout phone in <Link href="/dashboard/settings" style={{ color: "var(--brand)" }}>Settings</Link>.
          </p>
        </div>

        <div className="card payouts-history">
          <h3 className="dash-card-title">Payout history</h3>
          {payouts.length === 0 ? (
            <div className="muted dash-empty">No payouts yet.</div>
          ) : (
            <>
              <div className="dash-mobile-list">
                {payouts.map((t) => (
                  <div key={t.id} className="dash-m-card">
                    <div className="dash-m-row">
                      <span className="dash-m-title">{t.customer_name || "Recipient"}</span>
                      <StatusPill status={t.status} />
                    </div>
                    <div className="dash-m-row" style={{ marginTop: 8 }}>
                      <span className="dash-m-amount" style={{ color: "#fca5a5" }}>- TZS {(Number(t.amount) + Number(t.fee)).toLocaleString()}</span>
                      <span className="dash-m-muted">{fmtDate(t.created_at)}</span>
                    </div>
                    <div className="dash-m-sub">
                      <span>Amount TZS {Number(t.amount).toLocaleString()} &middot; Fee TZS {Number(t.fee).toLocaleString()}</span>
                    </div>
                    <div className="dash-m-sub">
                      <span>{t.phone || "-"}</span>
                      <span className="dash-mono">{t.reference}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="table-wrap dash-table">
                <table>
                  <thead><tr><th>Reference</th><th>Recipient</th><th>Amount</th><th>Fee</th><th>Total deducted</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {payouts.map((t) => (
                      <tr key={t.id}>
                        <td style={{ fontFamily: "ui-monospace,monospace", fontSize: 12 }}>{t.reference}</td>
                        <td>{t.customer_name || "-"}<div className="muted" style={{ fontSize: 12 }}>{t.phone || ""}</div></td>
                        <td style={{ whiteSpace: "nowrap" }}>TZS {Number(t.amount).toLocaleString()}</td>
                        <td className="muted" style={{ whiteSpace: "nowrap" }}>TZS {Number(t.fee).toLocaleString()}</td>
                        <td style={{ color: "#fca5a5", whiteSpace: "nowrap" }}>TZS {(Number(t.amount) + Number(t.fee)).toLocaleString()}</td>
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
    </div>
  );
}
