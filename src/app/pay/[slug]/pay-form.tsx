"use client";
import { useState } from "react";

export default function PayForm({ slug, fixedAmount }: { slug: string; fixedAmount: number | null }) {
  const [amount, setAmount] = useState(fixedAmount ? String(fixedAmount) : "");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{type:"ok"|"err"; text:string} | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, amount: Number(amount), phone, customer_name: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment could not be started.");
      setMsg({ type:"ok", text: data.message || "Payment request sent. Check your phone to confirm with your PIN." });
    } catch (err: unknown) {
      setMsg({ type:"err", text: err instanceof Error ? err.message : "Payment failed." });
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit}>
      {msg && <div className={msg.type==="ok" ? "form-success" : "form-error"}>{msg.text}</div>}
      <div className="input-row">
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" required />
      </div>
      <div className="input-row">
        <label htmlFor="phone">Mobile money number</label>
        <input id="phone" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX or 2557XXXXXXXX" required />
      </div>
      <div className="input-row">
        <label htmlFor="amount">Amount (TZS)</label>
        <input id="amount" type="number" min="100" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 5000" required readOnly={!!fixedAmount} />
      </div>
      <button className="btn btn-primary" style={{width:"100%"}} type="submit" disabled={loading}>
        {loading ? "Sending request..." : `Pay ${amount ? `TZS ${Number(amount).toLocaleString()}` : ""}`}
      </button>
    </form>
  );
}
