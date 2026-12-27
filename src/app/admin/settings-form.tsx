"use client";
import { useState } from "react";

export default function AdminSettingsForm({ initial }: { initial: Record<string,string> }) {
  const [form, setForm] = useState({
    collection_fee_percent: initial.collection_fee_percent ?? "2",
    collection_fee_flat: initial.collection_fee_flat ?? "0",
    payout_fee_percent: initial.payout_fee_percent ?? "2",
    payout_fee_flat: initial.payout_fee_flat ?? "0",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set(k: keyof typeof form, v: string) { setForm(p => ({...p, [k]: v})); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    const res = await fetch("/api/admin/settings", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(form) });
    const data = await res.json();
    setMsg(res.ok ? "Settings saved." : (data.error || "Failed to save."));
    setLoading(false);
  }

  return (
    <form onSubmit={save}>
      {msg && <div className={msg.includes("saved") ? "form-success" : "form-error"}>{msg}</div>}
      <div className="grid-2">
        <div className="input-row">
          <label>Collection fee percent (%)</label>
          <input type="number" min="0" step="0.1" value={form.collection_fee_percent} onChange={e=>set("collection_fee_percent", e.target.value)} />
          <div className="input-hint">Deducted from each successful collection (merchant receives amount minus fee).</div>
        </div>
        <div className="input-row">
          <label>Collection fee flat (TZS)</label>
          <input type="number" min="0" step="1" value={form.collection_fee_flat} onChange={e=>set("collection_fee_flat", e.target.value)} />
        </div>
        <div className="input-row">
          <label>Payout fee percent (%)</label>
          <input type="number" min="0" step="0.1" value={form.payout_fee_percent} onChange={e=>set("payout_fee_percent", e.target.value)} />
          <div className="input-hint">Deducted from merchant balance when they make a payout (on top of payout amount).</div>
        </div>
        <div className="input-row">
          <label>Payout fee flat (TZS)</label>
          <input type="number" min="0" step="1" value={form.payout_fee_flat} onChange={e=>set("payout_fee_flat", e.target.value)} />
        </div>
      </div>
      <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Saving..." : "Save fee settings"}</button>
    </form>
  );
}
