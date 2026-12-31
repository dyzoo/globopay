import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb, { uid } from "@/lib/db";
import { revalidatePath } from "next/cache";


async function createLink(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const title = String(formData.get("title") || "").trim();
  const amountRaw = String(formData.get("amount") || "").trim();
  const description = String(formData.get("description") || "").trim();
  if (!title) return;
  const amount = amountRaw ? parseInt(amountRaw, 10) : null;
  const slug = uid().slice(0, 8);
  const db = await getDb();
  await db.prepare(`INSERT INTO payment_links (id,user_id,title,description,amount,currency,slug,active) VALUES (?,?,?,?,?,'TZS',?,1)`)
    .run(uid(), user.id, title, description || null, Number.isFinite(amount as number) ? amount : null, slug);
  revalidatePath("/dashboard/links");
}

async function toggleLink(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const id = String(formData.get("id") || "");
  const active = String(formData.get("active") || "") === "1" ? 0 : 1;
  const db = await getDb();
  await db.prepare("UPDATE payment_links SET active=? WHERE id=? AND user_id=?").run(active, id, user.id);
  revalidatePath("/dashboard/links");
}

export default async function LinksPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = await getDb();
  const links = (await db.prepare("SELECT * FROM payment_links WHERE user_id=? ORDER BY created_at DESC").all(user.id)) as { id: string; title: string; description: string | null; amount: number | null; slug: string; active: number; created_at: string }[];
  const base = process.env.APP_URL || "http://localhost:3000";

  return (
    <div>
      <div style={{marginBottom:22}}>
        <h1 style={{fontSize:28, fontWeight:800, margin:"0 0 6px", letterSpacing:"-0.02em"}}>Payment links</h1>
        <p className="muted" style={{margin:0}}>Create shareable links and get paid without a website.</p>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{margin:"0 0 16px", fontSize:18, fontWeight:700}}>Create a payment link</h3>
          <form action={createLink}>
            <div className="input-row">
              <label htmlFor="title">Title *</label>
              <input id="title" name="title" placeholder="e.g. School fees - Term 1" required />
            </div>
            <div className="input-row">
              <label htmlFor="amount">Amount (TZS)</label>
              <input id="amount" name="amount" type="number" min="100" placeholder="Leave empty to let customer enter amount" />
              <div className="input-hint">Optional. If empty, the customer will choose the amount.</div>
            </div>
            <div className="input-row">
              <label htmlFor="description">Description</label>
              <input id="description" name="description" placeholder="What's this payment for?" />
            </div>
            <button className="btn btn-primary" type="submit">Create link</button>
          </form>
        </div>

        <div className="card">
          <h3 style={{margin:"0 0 10px", fontSize:18, fontWeight:700}}>How links work</h3>
          <ol className="muted" style={{lineHeight:1.9, paddingLeft:18, margin:0, fontSize:14}}>
            <li>Create a link with a title and optional fixed amount.</li>
            <li>Share it on WhatsApp, SMS, Instagram, or email.</li>
            <li>Your customer opens the link and pays via mobile money.</li>
            <li>The payment appears in your transactions automatically.</li>
          </ol>
          <div style={{marginTop:18, padding:14, background:"#0a1a17", border:"1px solid var(--line)", borderRadius:10, fontSize:13}} className="muted">
            Note: Payments on links go through mobile money confirmation. Make sure your domain (<code>APP_URL</code>) is public so Settlo can deliver status webhooks.
          </div>
        </div>
      </div>

      <div className="card" style={{marginTop:24}}>
        <h3 style={{margin:"0 0 8px", fontSize:18, fontWeight:700}}>Your links</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Amount</th><th>Link</th><th>Status</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {links.length === 0 ? (
                <tr><td colSpan={6} className="muted" style={{padding:"28px 12px", textAlign:"center"}}>No payment links yet.</td></tr>
              ) : links.map(l => {
                const url = `${base}/pay/${l.slug}`;
                return (
                  <tr key={l.id}>
                    <td style={{fontWeight:600}}>{l.title}<div className="muted" style={{fontSize:12, fontWeight:400}}>{l.description || ""}</div></td>
                    <td>{l.amount ? `TZS ${Number(l.amount).toLocaleString()}` : <span className="muted">Any amount</span>}</td>
                    <td><a href={url} target="_blank" style={{color:"var(--brand)", fontSize:13, wordBreak:"break-all"}}>{url}</a></td>
                    <td><span className={`pill ${l.active ? "green":"gray"}`}>{l.active ? "active":"inactive"}</span></td>
                    <td className="muted" style={{fontSize:12}}>{new Date(l.created_at).toLocaleString()}</td>
                    <td>
                      <form action={toggleLink}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="active" value={String(l.active)} />
                        <button className="btn btn-ghost btn-sm" type="submit">{l.active ? "Disable" : "Enable"}</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


