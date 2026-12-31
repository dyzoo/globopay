"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { defaultPhone: string; balance: number; feePercent: number; feeFlat: number };

export default function PayoutForm({ defaultPhone, balance, feePercent, feeFlat }: Props) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  const [recipientName, setRecipientName] = useState("");
  const [note, setNote] = useState("");
  const [otpId, setOtpId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{type:"ok"|"err"; text:string} | null>(null);
  const [loading, setLoading] = useState(false);
  const [feeInfo, setFeeInfo] = useState<{fee:number; total:number} | null>(null);

  const amt = Math.round(Number(amount) || 0);
  const estFee = Math.round((amt * feePercent / 100) + feeFlat);
  const estTotal = amt + estFee;

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setLoading(true);
    try {
      const res = await fetch("/api/payout/request", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ amount: amt, phone, recipient_name: recipientName, note }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to request OTP");
      setOtpId(data.otp_id);
      setFeeInfo({ fee: data.fee, total: data.total_deduct });
      setMsg({ type:"ok", text: `${data.message} (sent to ${data.sent_to})` });
    } catch (err: unknown) { setMsg({ type:"err", text: err instanceof Error ? err.message : "Failed" }); }
    finally { setLoading(false); }
  }

  async function confirmOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setLoading(true);
    try {
      const res = await fetch("/api/payout/confirm", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ otp_id: otpId, code }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to confirm payout");
      setMsg({ type:"ok", text: `Payout submitted. Reference: ${data.reference}. Status: ${data.status}.` });
      setOtpId(null); setCode(""); setAmount(""); setNote(""); setRecipientName(""); setFeeInfo(null);
      router.refresh();
    } catch (err: unknown) { setMsg({ type:"err", text: err instanceof Error ? err.message : "Failed" }); }
    finally { setLoading(false); }
  }

  return (
    <div className="card dash-payout-form-card">
      <h3 className="dash-card-title">Make a payout</h3>
      <p className="muted" style={{ fontSize: 14, lineHeight: 1.7, margin: "0 0 16px" }}>
        Send money to a mobile wallet. An OTP will be sent to your registered phone number to confirm the payout.
      </p>
      <div className="dash-fee-box">
        <div className="dash-m-row" style={{ fontSize: 14 }}><span className="muted">Available balance</span><span style={{ fontWeight: 700 }}>TZS {balance.toLocaleString()}</span></div>
        <div className="dash-m-row" style={{ fontSize: 14, marginTop: 6 }}><span className="muted">Payout fee</span><span>{feePercent}% {feeFlat ? `+ TZS ${feeFlat.toLocaleString()}` : ""}</span></div>
        {amt > 0 && (
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--line)", color: "#fcd34d", fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><span>Estimated total deduction</span><span style={{ fontWeight: 700, whiteSpace: "nowrap" }}>TZS {estTotal.toLocaleString()}</span></div>
            <div className="muted" style={{ fontSize: 12, marginTop: 3, textAlign: "right" }}>Includes fee of TZS {estFee.toLocaleString()}</div>
          </div>
        )}
      </div>

      {msg && <div className={msg.type === "ok" ? "form-success" : "form-error"} style={{ overflowWrap: "anywhere" }}>{msg.text}</div>}

      {!otpId ? (
        <form onSubmit={requestOtp}>
          <div className="input-row">
            <label htmlFor="payout-amount">Amount (TZS)</label>
            <input id="payout-amount" type="number" inputMode="numeric" min="1000" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 20000" required />
          </div>
          <div className="input-row">
            <label htmlFor="payout-phone">Payout phone number (recipient wallet)</label>
            <input id="payout-phone" inputMode="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX" required />
            <div className="input-hint">The mobile money number that will receive the payout.</div>
          </div>
          <div className="input-row">
            <label htmlFor="payout-recipient">Recipient name</label>
            <input id="payout-recipient" autoComplete="name" value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder="Recipient full name" required />
          </div>
          <div className="input-row">
            <label htmlFor="payout-note">Note (optional)</label>
            <input id="payout-note" value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Supplier payment" />
          </div>
          <button className="btn btn-primary dash-full-btn" type="submit" disabled={loading || amt < 1000}>{loading ? "Sending OTP..." : "Request OTP & continue"}</button>
        </form>
      ) : (
        <form onSubmit={confirmOtp}>
          <div className="form-success" style={{ marginBottom: 16, overflowWrap: "anywhere" }}>
            OTP sent to your registered phone number. Enter it below to confirm payout of <strong>TZS {amt.toLocaleString()}</strong> to <strong>{phone}</strong>.
            {feeInfo && <div style={{ marginTop: 6 }}>Fee: TZS {feeInfo.fee.toLocaleString()} &middot; Total deducted: TZS {feeInfo.total.toLocaleString()}</div>}
          </div>
          <div className="input-row">
            <label htmlFor="payout-otp">Enter OTP code</label>
            <input id="payout-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" required maxLength={6} />
          </div>
          <div className="dash-action-row">
            <button className="btn btn-primary" type="submit" disabled={loading || code.length < 4}>{loading ? "Confirming..." : "Confirm payout"}</button>
            <button type="button" className="btn btn-outline" onClick={() => { setOtpId(null); setCode(""); setMsg(null); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
