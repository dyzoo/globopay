import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb, { uid } from "@/lib/db";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";


function hashKey(key: string) {
  return crypto.createHash("sha256").update(key).digest("hex");
}

async function createKey(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.status !== "approved") return;
  const name = String(formData.get("name") || "").trim() || "Default key";
  const raw = "gp_live_" + crypto.randomBytes(24).toString("hex");
  const db = await getDb();
  await db.prepare(`INSERT INTO api_keys (id,user_id,name,key_prefix,key_hash,key_plain) VALUES (?,?,?,?,?,?)`)
    .run(uid(), user.id, name, raw.slice(0, 14) + "…", hashKey(raw), raw);
  revalidatePath("/dashboard/developers");
}

async function revokeKey(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const id = String(formData.get("id") || "");
  const db = await getDb();
  db.prepare("UPDATE api_keys SET revoked_at=NOW() WHERE id=? AND user_id=? AND revoked_at IS NULL").run(id, user.id);
  revalidatePath("/dashboard/developers");
}

export default async function DevelopersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const keys = (await db.prepare("SELECT id,name,key_prefix,key_plain,created_at,revoked_at FROM api_keys WHERE user_id=? ORDER BY created_at DESC").all(user.id)) as any[];

  return (
    <div>
      <div style={{marginBottom:22}}>
        <h1 style={{fontSize:28, fontWeight:800, margin:"0 0 6px", letterSpacing:"-0.02em"}}>Developers</h1>
        <p className="muted" style={{margin:0}}>Manage your API keys and integrate GloboPay into your product.</p>
      </div>

      {user.status !== "approved" && (
        <div style={{background:"#3a2f12", border:"1px solid #6b5620", color:"#fcd34d", padding:"16px 18px", borderRadius:12, marginBottom:22, lineHeight:1.7}}>
          <strong>API keys are available after approval.</strong> Your business is still under review. Once approved, you can generate live API keys here.
        </div>
      )}

      <div className="grid-2" style={{marginBottom:24}}>
        <div className="card">
          <h3 style={{margin:"0 0 10px", fontSize:18, fontWeight:700}}>Create an API key</h3>
          <p className="muted" style={{fontSize:14, lineHeight:1.7, margin:"0 0 16px"}}>Keys are secret. Store them on your server and never expose them in browser or mobile code.</p>
          <form action={createKey}>
            <div className="input-row">
              <label htmlFor="name">Key name</label>
              <input id="name" name="name" placeholder="e.g. Production server" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={user.status !== "approved"}>Generate API key</button>
          </form>
        </div>
        <div className="card">
          <h3 style={{margin:"0 0 10px", fontSize:18, fontWeight:700}}>Quick start</h3>
          <div className="code-block" style={{fontSize:12}}>
            <div className="m"># Create a collection</div>
            <div><span className="k">curl</span> -X POST {process.env.APP_URL || "https://globopay.co.tz"}/api/v1/collect \</div>
            <div>  -H <span className="s">&quot;Authorization: Bearer gp_live_...&quot;</span> \</div>
            <div>  -H <span className="s">&quot;Idempotency-Key: order-001&quot;</span> \</div>
            <div>  -d <span className="s">&apos;{"{ \"amount\":5000, \"phone\":\"255712345678\", \"customer_name\":\"Asha\" }"}&apos;</span></div>
          </div>
          <a href="/docs" style={{display:"inline-block", marginTop:14, color:"var(--brand)", fontWeight:700, fontSize:14}}>Full API reference →</a>
        </div>
      </div>

      <div className="card">
        <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Your API keys</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Key</th><th>Created</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {keys.length === 0 ? (
                <tr><td colSpan={5} className="muted" style={{padding:"28px 12px", textAlign:"center"}}>No API keys yet.</td></tr>
              ) : keys.map(k => (
                <tr key={k.id}>
                  <td style={{fontWeight:600}}>{k.name}</td>
                  <td style={{fontFamily:"ui-monospace,monospace", fontSize:12}}>
                    {k.revoked_at ? <span className="muted">{k.key_prefix}</span> : <span>{k.key_plain}</span>}
                    {!k.revoked_at && <div className="muted" style={{fontSize:11, marginTop:4}}>Copy this key now and store it safely.</div>}
                  </td>
                  <td className="muted" style={{fontSize:12}}>{new Date(k.created_at).toLocaleString()}</td>
                  <td>{k.revoked_at ? <span className="pill gray">revoked</span> : <span className="pill green">active</span>}</td>
                  <td>
                    {!k.revoked_at && (
                      <form action={revokeKey}>
                        <input type="hidden" name="id" value={k.id} />
                        <button className="btn btn-ghost btn-sm" type="submit" style={{color:"#fca5a5"}}>Revoke</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

