"use client";
import { useState } from "react";

export function BalanceCard({ balance }: { balance: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="card dash-stat-card dash-balance-card">
      <div className="dash-balance-top">
        <span className="stat-label dash-balance-label">Available balance</span>
        <button onClick={() => setShow((s) => !s)} className="dash-show-btn" type="button" aria-label={show ? "Hide balance" : "Show balance"}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <div className="stat-value dash-stat-value" style={{ letterSpacing: show ? undefined : "0.02em" }}>
        {show ? (
          <><span className="dash-currency">TZS</span>{Number(balance || 0).toLocaleString()}</>
        ) : "TZS \u2022\u2022\u2022\u2022\u2022"}
      </div>
      <div className="muted dash-stat-sub">Net after fees &amp; payouts</div>
    </div>
  );
}
