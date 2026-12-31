"use client";
import { useState } from "react";

type Props = { defaultPhone: string; balance: number; feePercent: number; feeFlat: number };

export default function PayoutForm({ defaultPhone, balance, feePercent, feeFlat }: Props) {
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
      setOtpId(null); setCode(""); setAmount(""); setNote(""); setRecipientName("");
    } catch (err: unknown) { setMsg({ type:"err", text: err instanceof Error ? err.message : "Failed" }); }
    finally { setLoading(false); }
  }

  return (
    <div className="card">
      <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Make a payout</h3>
      <p className="muted" style={{fontSize:14, lineHeight:1.7, margin:"0 0 16px"}}>
        Send money to a mobile wallet. An OTP will be sent to your registered phone number to confirm the payout.
      </p>
      <div style={{background:"#0a1a17", border:"1px solid var(--line)", borderRadius:10, padding:"12px 14px", marginBottom:16, fontSize:14}}>
        <div style={{display:"flex", justifyContent:"space-between", gap:12}}><span className="muted">Available balance</span><span style={{fontWeight:700}}>TZS {balance.toLocaleString()}</span></div>
        <div style={{display:"flex", justifyContent:"space-between", gap:12, marginTop:6}}><span className="muted">Payout fee</span><span>{feePercent}% {feeFlat ? `+ TZS ${feeFlat.toLocaleString()}` : ""}</span></div>
        {amt > 0 && <div style={{display:"flex", justifyContent:"space-between", gap:12, marginTop:6, color:"#fcd34d"}}><span>Estimated total deduction</span><span style={{fontWeight:700}}>TZS {estTotal.toLocaleString()} (fee TZS {estFee.toLocaleString()})</span></div>}
      </div>

      {msg && <div className={msg.type==="ok" ? "form-success" : "form-error"}>{msg.text}</div>}

      {!otpId ? (
        <form onSubmit={requestOtp}>
          <div className="input-row">
            <label>Amount (TZS)</label>
            <input type="number" min="1000" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 20000" required />
          </div>
          <div className="input-row">
            <label>Payout phone number (recipient wallet)</label>
            <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX" required />
            <div className="input-hint">The mobile money number that will receive the payout.</div>
          </div>
          <div className="input-row">
            <label>Recipient name</label>
            <input value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder="Recipient full name" required />
          </div>
          <div className="input-row">
            <label>Note (optional)</label>
            <input value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Supplier payment" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading || amt < 1000}>{loading ? "Sending OTP..." : "Request OTP & continue"}</button>
        </form>
      ) : (
        <form onSubmit={confirmOtp}>
          <div className="form-success" style={{marginBottom:16}}>
            OTP sent to your registered phone number. Enter it below to confirm payout of <strong>TZS {amt.toLocaleString()}</strong> to <strong>{phone}</strong>.
            {feeInfo && <div style={{marginTop:6}}>Fee: TZS {feeInfo.fee.toLocaleString()} · Total deducted: TZS {feeInfo.total.toLocaleString()}</div>}
          </div>
          <div className="input-row">
            <label>Enter OTP code</label>
            <input value={code} onChange={e=>setCode(e.target.value)} placeholder="6-digit code" required maxLength={6} />
          </div>
          <div style={{display:"flex", gap:10, flexWrap:"wrap"}}>
            <button className="btn btn-primary" type="submit" disabled={loading || code.length < 4}>{loading ? "Confirming..." : "Confirm payout"}</button>
            <button type="button" className="btn btn-outline" onClick={() => { setOtpId(null); setCode(""); setMsg(null); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
