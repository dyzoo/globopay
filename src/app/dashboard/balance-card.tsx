"use client";
import { useState } from "react";

export function BalanceCard({ balance }: { balance: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="card">
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12}}>
        <div>
          <div className="stat-label">Available balance</div>
          <div className="stat-value" style={{letterSpacing: show ? undefined : "0.04em"}}>
            {show ? `TZS ${Number(balance||0).toLocaleString()}` : "TZS ••••••"}
          </div>
          <div className="muted" style={{fontSize:12, marginTop:8}}>Net available (after fees & payouts)</div>
        </div>
        <button onClick={() => setShow(s=>!s)} className="btn btn-ghost btn-sm" style={{border:"1px solid var(--line)", whiteSpace:"nowrap"}}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
