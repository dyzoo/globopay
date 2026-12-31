import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import getDb, { hashPassword, verifyPassword } from "@/lib/db";
import { revalidatePath } from "next/cache";

async function updateProfile(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const payout_phone = String(formData.get("payout_phone") || "").trim();
  const business_name = String(formData.get("business_name") || "").trim();
  const business_address = String(formData.get("business_address") || "").trim();
  if (!name || !phone) redirect("/dashboard/settings?error=profile");
  const db = await getDb();
  await db.prepare("UPDATE users SET name=?, phone=?, payout_phone=?, business_name=?, business_address=? WHERE id=?")
    .run(name, phone, payout_phone || null, business_name || null, business_address || null, user.id);
  revalidatePath("/dashboard/settings");
  redirect("/dashboard/settings?saved=profile");
}

async function updatePassword(formData: FormData) {
  "use server";
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const current = String(formData.get("current") || "");
  const next = String(formData.get("next") || "");
  if (next.length < 10 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) redirect("/dashboard/settings?error=pwweak");
  const db = await getDb();
  const row = await db.prepare("SELECT password_hash FROM users WHERE id=?").get(user.id) as {password_hash:string}|undefined;
  if (!row || !verifyPassword(current, row.password_hash)) redirect("/dashboard/settings?error=pwcurrent");
  await db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hashPassword(next), user.id);
  const jar = await cookies();
  const currentToken = jar.get("gp_session")?.value || "";
  await db.prepare("DELETE FROM sessions WHERE user_id=? AND id<>?").run(user.id, currentToken);
  revalidatePath("/dashboard/settings");
  redirect("/dashboard/settings?saved=password");
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const db = await getDb();
  const full = (await db.prepare("SELECT * FROM users WHERE id=?").get(user.id)) as Record<string, string | null>;

  const errorMsg = sp.error === "pwweak" ? "New password must be at least 10 characters and include letters and numbers."
    : sp.error === "pwcurrent" ? "Current password is incorrect."
    : sp.error === "profile" ? "Name and phone are required." : null;
  const savedMsg = sp.saved === "profile" ? "Profile updated."
    : sp.saved === "password" ? "Password updated. Other sessions have been signed out." : null;

  return (
    <div>
      <div className="dash-page-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="dash-title">Settings</h1>
          <p className="dash-subtitle">Manage your account and business details.</p>
        </div>
      </div>

      {savedMsg && <div className="form-success">{savedMsg}</div>}
      {errorMsg && <div className="form-error">{errorMsg}</div>}

      <div className="grid-2 settings-grid">
        <div className="card">
          <h3 className="dash-card-title">Business profile</h3>
          <form action={updateProfile}>
            <div className="input-row">
              <label htmlFor="name">Full name</label>
              <input id="name" name="name" autoComplete="name" defaultValue={full.name || ""} required />
            </div>
            <div className="input-row">
              <label htmlFor="email">Email (read-only)</label>
              <input id="email" type="email" defaultValue={full.email || ""} disabled />
            </div>
            <div className="input-row">
              <label htmlFor="phone">Registered phone number (receives OTP)</label>
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={full.phone || ""} required />
            </div>
            <div className="input-row">
              <label htmlFor="payout_phone">Payout phone number (receives payouts)</label>
              <input id="payout_phone" name="payout_phone" type="tel" inputMode="tel" defaultValue={full.payout_phone || ""} placeholder="07XXXXXXXX" />
              <div className="input-hint">Default destination for payouts. OTP confirmation is sent to your registered phone.</div>
            </div>
            <div className="input-row">
              <label htmlFor="business_name">Business name</label>
              <input id="business_name" name="business_name" autoComplete="organization" defaultValue={full.business_name || ""} />
            </div>
            <div className="input-row">
              <label htmlFor="business_address">Business address</label>
              <input id="business_address" name="business_address" autoComplete="street-address" defaultValue={full.business_address || ""} />
            </div>
            <button className="btn btn-primary dash-full-btn" type="submit">Save changes</button>
          </form>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          <div className="card">
            <h3 className="dash-card-title">Account status</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {[
                ["Status", full.status],
                ["Role", full.role],
                ["Business type", full.business_type || "-"],
                ["TIN", full.tin || "-"],
                ["BRELA", full.brela || "-"],
                ["NIDA", full.nida || "-"],
              ].map(([k,v]) => (
                <div key={k as string} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)", fontSize: 14 }}>
                  <span className="muted" style={{ flexShrink: 0 }}>{k as string}</span>
                  <span style={{ fontWeight: 600, textAlign: "right", minWidth: 0, overflowWrap: "anywhere", textTransform: k === "Status" || k === "Role" ? "capitalize" : "none" }}>{v as string}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="dash-card-title">Change password</h3>
            <form action={updatePassword}>
              <div className="input-row">
                <label htmlFor="current">Current password</label>
                <input id="current" name="current" type="password" autoComplete="current-password" required />
              </div>
              <div className="input-row">
                <label htmlFor="next">New password</label>
                <input id="next" name="next" type="password" autoComplete="new-password" required minLength={10} />
                <div className="input-hint">At least 10 characters, including letters and numbers.</div>
              </div>
              <button className="btn btn-outline dash-full-btn" type="submit">Update password</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
