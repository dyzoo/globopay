import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { DashIcon, DashNavLinks } from "@/components/dash-nav";
import { DashMobileChrome } from "@/components/dash-mobile-chrome";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");

  const initials = user.name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <>
      <DashMobileChrome user={user} />
      <div className="dash-shell">
        <aside className="dash-sidebar">
          <Link href="/dashboard" className="nav-logo dash-brand-link">
            <Logo size={150} variant="dark" />
          </Link>

          <div className="dash-profile">
            <div className="dash-profile-biz">{user.business_name || user.name}</div>
            <div className="dash-profile-email">{user.email}</div>
            <div style={{ marginTop: 10 }}>
              <span className={`pill ${user.status === "approved" ? "green" : user.status === "suspended" ? "red" : "yellow"}`}>{user.status}</span>
            </div>
          </div>

          <DashNavLinks />

          <div className="dash-extras">
            <Link href="/docs" className="dash-link">
              <span className="dash-link-icon" style={{ color: "var(--muted)" }}><DashIcon name="docs" /></span>
              <span>API docs</span>
            </Link>
            <form action="/api/auth/logout" method="POST" style={{ margin: 0 }}>
              <button type="submit" className="dash-link dash-logout-btn">
                <span className="dash-link-icon" style={{ color: "var(--muted)" }}><DashIcon name="logout" /></span>
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </aside>

        <div className="dash-main">
          <header className="dash-header">
            <div className="muted" style={{ fontSize: 14 }}>Merchant dashboard</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span className="muted" style={{ fontSize: 13 }}>{user.name}</span>
              <div className="dash-avatar">{initials}</div>
            </div>
          </header>
          <main className="dash-content">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
