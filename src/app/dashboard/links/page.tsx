import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import getDb, { uid } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { CopyButton, ShareButton } from "@/components/copy-button";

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
      <div className="dash-page-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="dash-title">Payment links</h1>
          <p className="dash-subtitle">Create shareable links and get paid without a website.</p>
        </div>
      </div>

      <div className="links-layout">
        <div className="card links-create">
          <h3 className="dash-card-title">Create a payment link</h3>
          <form action={createLink}>
            <div className="input-row">
              <label htmlFor="title">Title *</label>
              <input id="title" name="title" placeholder="e.g. School fees - Term 1" required />
            </div>
            <div className="input-row">
              <label htmlFor="amount">Amount (TZS)</label>
              <input id="amount" name="amount" type="number" inputMode="numeric" min="100" placeholder="Leave empty for customer to enter" />
              <div className="input-hint">Optional. If empty, the customer will choose the amount.</div>
            </div>
            <div className="input-row">
              <label htmlFor="description">Description</label>
              <input id="description" name="description" placeholder="What's this payment for?" />
            </div>
            <button className="btn btn-primary" type="submit">Create link</button>
          </form>
        </div>

        <div className="card links-list-card">
          <h3 className="dash-card-title">Your links</h3>
          {links.length === 0 ? (
            <div className="muted dash-empty">No payment links yet. Create your first link above.</div>
          ) : (
            <>
              <div className="dash-mobile-list">
                {links.map((l) => {
                  const url = `${base}/pay/${l.slug}`;
                  const wa = `https://wa.me/?text=${encodeURIComponent(`${l.title} - pay here: ${url}`)}`;
                  return (
                    <div key={l.id} className="dash-m-card">
                      <div className="dash-m-row">
                        <span className="dash-m-title">{l.title}</span>
                        <span className={`pill ${l.active ? "green" : "gray"}`}>{l.active ? "active" : "inactive"}</span>
                      </div>
                      {l.description && <div className="dash-m-sub" style={{ marginTop: 4 }}><span>{l.description}</span></div>}
                      <div style={{ fontWeight: 700, fontSize: 16, marginTop: 8, color: "var(--brand)" }}>
                        {l.amount ? `TZS ${Number(l.amount).toLocaleString()}` : "Any amount"}
                      </div>
                      <div className="dash-url-box">{url}</div>
                      <div className="dash-m-actions">
                        <CopyButton text={url} label="Copy link" />
                        <a className="btn btn-primary btn-sm" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                        <ShareButton url={url} title={l.title} />
                        <a className="btn btn-ghost btn-sm" href={url} target="_blank" rel="noopener noreferrer">Open</a>
                      </div>
                      <form action={toggleLink} style={{ marginTop: 8 }}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="active" value={String(l.active)} />
                        <button className="btn btn-outline btn-sm dash-full-btn" type="submit">{l.active ? "Disable link" : "Enable link"}</button>
                      </form>
                    </div>
                  );
                })}
              </div>

              <div className="table-wrap dash-table">
                <table>
                  <thead><tr><th>Title</th><th>Amount</th><th>Link</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {links.map((l) => {
                      const url = `${base}/pay/${l.slug}`;
                      return (
                        <tr key={l.id}>
                          <td style={{ fontWeight: 600 }}>{l.title}<div className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{l.description || ""}</div></td>
                          <td style={{ whiteSpace: "nowrap" }}>{l.amount ? `TZS ${Number(l.amount).toLocaleString()}` : <span className="muted">Any amount</span>}</td>
                          <td>
                            <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--brand)", fontSize: 13, overflowWrap: "anywhere" }}>{url}</a>
                            <div style={{ marginTop: 6 }}><CopyButton text={url} label="Copy" className="btn btn-ghost btn-sm" /></div>
                          </td>
                          <td><span className={`pill ${l.active ? "green" : "gray"}`}>{l.active ? "active" : "inactive"}</span></td>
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
            </>
          )}
        </div>

        <div className="card links-help">
          <h3 className="dash-card-title">How links work</h3>
          <ol className="muted" style={{ lineHeight: 1.85, paddingLeft: 18, margin: 0, fontSize: 14 }}>
            <li>Create a link with a title and optional fixed amount.</li>
            <li>Share it on WhatsApp, SMS, Instagram, or email.</li>
            <li>Your customer opens the link and pays via mobile money.</li>
            <li>The payment appears in your transactions automatically.</li>
          </ol>
          <div style={{ marginTop: 16, padding: 12, background: "#0a1a17", border: "1px solid var(--line)", borderRadius: 10, fontSize: 13, overflowWrap: "anywhere" }} className="muted">
            Note: Payments on links go through mobile money confirmation. Make sure your <code>APP_URL</code> is public so Settlo can deliver status webhooks.
          </div>
        </div>
      </div>
    </div>
  );
}
