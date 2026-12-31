"use client";
import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "General inquiry", message: "" });
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send message.");
      setMsg({ type: "ok", text: data.message || "Message sent." });
      setForm({ name: "", email: "", subject: "General inquiry", message: "" });
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "Could not send message." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {msg && <div className={msg.type === "ok" ? "form-success" : "form-error"}>{msg.text}</div>}
      <div className="input-row">
        <label htmlFor="name">Full name</label>
        <input id="name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Your name" required />
      </div>
      <div className="input-row">
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="you@company.com" required />
      </div>
      <div className="input-row">
        <label htmlFor="subject">Subject</label>
        <select id="subject" value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}>
          <option>General inquiry</option>
          <option>Sales / volume pricing</option>
          <option>Integration support</option>
          <option>Account & verification</option>
          <option>Partnership</option>
        </select>
      </div>
      <div className="input-row">
        <label htmlFor="message">Message</label>
        <textarea id="message" rows={5} value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} placeholder="How can we help?" required style={{resize:"vertical"}} />
      </div>
      <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Sending..." : "Send message"}</button>
    </form>
  );
}
