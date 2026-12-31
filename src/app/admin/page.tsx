import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { Logo } from "@/components/logo";
import AdminSettingsForm from "./settings-form";


async function setStatus(formData: FormData) {
  "use server";
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login");
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!["approved","pending","suspended"].includes(status)) return;
  const db = await getDb();
  await db.prepare("UPDATE users SET status=? WHERE id=? AND role!='admin'").run(status, id);
  revalidatePath("/admin");
}

function Pill({ status }: { status: string }) {
  const map: Record<string,string> = { approved:"green", pending:"yellow", suspended:"red" };
  return <span className={`pill ${map[status]||"gray"}`}>{status}</span>;
}

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/dashboard");

  const db = await getDb();
  const users = (await db.prepare(
    `SELECT id,name,email,phone,business_name,business_type,tin,brela,nida,business_address,status,created_at
     FROM users WHERE role='merchant' ORDER BY created_at DESC`
  ).all()) as Record<string, string>[];
  const totals = {
    merchants: users.length,
    pending: users.filter(u=>u.status==="pending").length,
    approved: users.filter(u=>u.status==="approved").length,
  };
  const txCount = ((await db.prepare("SELECT COUNT(*) as c FROM transactions").get()) as { c: number }).c;
  const settingRows = (await db.prepare("SELECT key,value FROM settings").all()) as { key: string; value: string }[];
  const settings: Record<string,string> = {};
  for (const r of settingRows) settings[r.key] = r.value;
  const recentTx = (await db.prepare(
    "SELECT t.reference,t.type,t.amount,t.fee,t.status,t.created_at,u.business_name FROM transactions t JOIN users u ON u.id=t.user_id ORDER BY t.created_at DESC LIMIT 25"
  ).all()) as { reference: string; type: string; amount: number; fee: number; status: string; created_at: string; business_name: string | null }[];
  const messages = (await db.prepare(
    "SELECT name,email,subject,message,created_at FROM contact_messages ORDER BY created_at DESC LIMIT 20"
  ).all()) as { name: string; email: string; subject: string | null; message: string; created_at: string }[];
  const webhookEvents = (await db.prepare(
    "SELECT provider,reference,status,signature_valid,created_at FROM webhook_events ORDER BY created_at DESC LIMIT 20"
  ).all()) as { provider: string; reference: string | null; status: string | null; signature_valid: number; created_at: string }[];

  return (
    <div style={{minHeight:"100vh", background:"var(--bg)"}}>
      <header style={{borderBottom:"1px solid var(--line)", background:"#081614"}}>
        <div className="container admin-header-inner" style={{display:"flex", justifyContent:"space-between", alignItems:"center", minHeight:72, gap:16, paddingTop:10, paddingBottom:10}}>
          <div className="admin-brand" style={{display:"flex", alignItems:"center", gap:14}}>
            <Link href="/" style={{display:"inline-flex", alignItems:"center"}}>
              <Logo size={140} variant="dark" />
            </Link>
            <div style={{borderLeft:"1px solid var(--line)", paddingLeft:14}}>
              <div style={{fontWeight:700, fontSize:14, color:"var(--brand)"}}>Admin</div>
              <div className="muted" style={{fontSize:12}}>Merchant approvals & oversight</div>
            </div>
          </div>
          <div className="admin-account" style={{display:"flex", alignItems:"center", gap:14}}>
            <span className="muted" style={{fontSize:13}}>{user.email}</span>
            <form action="/api/auth/logout" method="POST"><button className="btn btn-ghost btn-sm" type="submit">Sign out</button></form>
          </div>
        </div>
      </header>

      <main className="container" style={{paddingTop:32, paddingBottom:48}}>
        <div style={{marginBottom:24}}>
          <h1 style={{fontSize:30, fontWeight:800, margin:"0 0 6px", letterSpacing:"-0.02em"}}>Merchant management</h1>
          <p className="muted" style={{margin:0}}>Review business details and approve merchants so they can generate API keys and accept payments.</p>
        </div>

        <div className="grid-4" style={{marginBottom:24}}>
          <div className="card"><div className="stat-label">Total merchants</div><div className="stat-value">{totals.merchants}</div></div>
          <div className="card"><div className="stat-label">Pending approval</div><div className="stat-value" style={{color:"#fcd34d"}}>{totals.pending}</div></div>
          <div className="card"><div className="stat-label">Approved</div><div className="stat-value" style={{color:"#6ee7b7"}}>{totals.approved}</div></div>
          <div className="card"><div className="stat-label">Total transactions</div><div className="stat-value">{txCount}</div></div>
        </div>

        <div className="card" style={{marginBottom:24}}>
          <h2 style={{fontSize:18, fontWeight:700, margin:"0 0 6px"}}>Fee settings</h2>
          <p className="muted" style={{fontSize:14, margin:"0 0 18px", lineHeight:1.7}}>Set the fees deducted on collections and payouts. Changes apply to new transactions.</p>
          <AdminSettingsForm initial={settings} />
        </div>

        <div className="card">
          <h2 style={{fontSize:18, fontWeight:700, margin:"0 0 8px"}}>Merchants</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Business</th><th>Contact</th><th>KYC details</th><th>Status</th><th>Joined</th><th>Action</th></tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr><td colSpan={6} className="muted" style={{padding:"28px 12px", textAlign:"center"}}>No merchants registered yet.</td></tr>
                ) : users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{fontWeight:700}}>{u.business_name || "—"}</div>
                      <div className="muted" style={{fontSize:12}}>{u.business_type || "No type"}</div>
                    </td>
                    <td>
                      <div>{u.name}</div>
                      <div className="muted" style={{fontSize:12}}>{u.email}</div>
                      <div className="muted" style={{fontSize:12}}>{u.phone}</div>
                    </td>
                    <td style={{fontSize:12, color:"var(--muted)", lineHeight:1.8}}>
                      <div>TIN: <span style={{color:"var(--text)"}}>{u.tin || "—"}</span></div>
                      <div>BRELA: <span style={{color:"var(--text)"}}>{u.brela || "—"}</span></div>
                      <div>NIDA: <span style={{color:"var(--text)"}}>{u.nida || "—"}</span></div>
                      <div>Addr: <span style={{color:"var(--text)"}}>{u.business_address || "—"}</span></div>
                    </td>
                    <td><Pill status={u.status} /></td>
                    <td className="muted" style={{fontSize:12, whiteSpace:"nowrap"}}>{new Date(u.created_at).toLocaleString()}</td>
                    <td>
                      <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
                        {u.status !== "approved" && (
                          <form action={setStatus}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="status" value="approved" />
                            <button className="btn btn-primary btn-sm" type="submit">Approve</button></form>
                        )}
                        {u.status !== "suspended" && (
                          <form action={setStatus}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="status" value="suspended" />
                            <button className="btn btn-ghost btn-sm" style={{color:"#fca5a5"}} type="submit">Suspend</button></form>
                        )}
                        {u.status === "suspended" && (
                          <form action={setStatus}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="status" value="pending" />
                            <button className="btn btn-outline btn-sm" type="submit">Set pending</button></form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{marginTop:24}}>
          <h2 style={{fontSize:18, fontWeight:700, margin:"0 0 12px"}}>Recent transactions</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Merchant</th><th>Type</th><th>Amount</th><th>Fee</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {recentTx.length === 0 ? (
                  <tr><td colSpan={7} className="muted" style={{padding:"20px 12px", textAlign:"center"}}>No transactions yet.</td></tr>
                ) : recentTx.map((t: { reference: string; type: string; amount: number; fee: number; status: string; created_at: string; business_name: string | null }, i: number) => (
                  <tr key={i}>
                    <td style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>{t.reference}</td>
                    <td>{t.business_name || "-"}</td>
                    <td style={{textTransform:"capitalize"}}>{t.type}</td>
                    <td>TZS {Number(t.amount).toLocaleString()}</td>
                    <td className="muted">TZS {Number(t.fee).toLocaleString()}</td>
                    <td><Pill status={t.status === "success" ? "approved" : t.status === "failed" ? "suspended" : "pending"} /> <span className="muted" style={{fontSize:12}}>{t.status}</span></td>
                    <td className="muted" style={{fontSize:12}}>{new Date(t.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid-2" style={{marginTop:24}}>
          <div className="card">
            <h2 style={{fontSize:18, fontWeight:700, margin:"0 0 12px"}}>Contact messages</h2>
            {messages.length === 0 ? <p className="muted" style={{margin:0, fontSize:14}}>No messages yet.</p> : (
              <div style={{display:"flex", flexDirection:"column", gap:12}}>
                {messages.map((m: { name: string; email: string; subject: string | null; message: string }, i: number) => (
                  <div key={i} style={{padding:12, background:"#0a1a17", border:"1px solid var(--line)", borderRadius:10}}>
                    <div style={{fontWeight:700, fontSize:13}}>{m.name} <span className="muted" style={{fontWeight:400}}>(&lt;{m.email}&gt;)</span></div>
                    <div style={{fontSize:13, color:"var(--brand)", margin:"2px 0"}}>{m.subject || "General"}</div>
                    <div style={{fontSize:13, color:"var(--muted)"}}>{m.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <h2 style={{fontSize:18, fontWeight:700, margin:"0 0 12px"}}>Webhook events</h2>
            {webhookEvents.length === 0 ? <p className="muted" style={{margin:0, fontSize:14}}>No webhook events yet.</p> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Reference</th><th>Status</th><th>Signed</th><th>Received</th></tr></thead>
                  <tbody>
                    {webhookEvents.map((w: { reference: string | null; status: string | null; signature_valid: number; created_at: string }, i: number) => (
                      <tr key={i}>
                        <td style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>{w.reference || "-"}</td>
                        <td>{w.status}</td>
                        <td>{w.signature_valid ? "Yes" : "No"}</td>
                        <td className="muted" style={{fontSize:12}}>{new Date(w.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

