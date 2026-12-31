"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { DashIcon, DashNavLinks, dashNavItems, isActivePath } from "@/components/dash-nav";

type User = { name: string; business_name: string | null; email: string; status: string };

export function DashMobileChrome({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials = user.name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const bottomTabs = [dashNavItems[0], dashNavItems[1], dashNavItems[2], dashNavItems[3]];
  const moreActive = open || (!bottomTabs.some((t) => isActivePath(pathname, t.href)) && pathname !== "/dashboard");

  return (
    <>
      <header className="dash-mobile-topbar">
        <button type="button" className="dash-icon-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
          <DashIcon name="menu" size={22} />
        </button>
        <Link href="/dashboard" className="dash-mobile-brand" aria-label="Go to dashboard">
          <Logo size={110} variant="dark" />
        </Link>
        <button type="button" className="dash-avatar-btn" onClick={() => setOpen(true)} aria-label="Account and menu">
          {initials}
        </button>
      </header>

      {open && (
        <div className="dash-drawer-root" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="dash-drawer-backdrop" onClick={() => setOpen(false)} />
          <aside className="dash-drawer">
            <div className="dash-drawer-head">
              <Logo size={125} variant="dark" />
              <button type="button" className="dash-icon-btn" onClick={() => setOpen(false)} aria-label="Close menu">
                <DashIcon name="close" size={22} />
              </button>
            </div>

            <div className="dash-drawer-profile">
              <div className="dash-drawer-biz">{user.business_name || user.name}</div>
              <div className="dash-drawer-email">{user.email}</div>
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span className={`pill ${user.status === "approved" ? "green" : user.status === "suspended" ? "red" : "yellow"}`}>{user.status}</span>
                <span className="muted" style={{ fontSize: 12 }}>{user.name}</span>
              </div>
            </div>

            <DashNavLinks onNavigate={() => setOpen(false)} />

            <div className="dash-drawer-footer">
              <Link href="/docs" className="dash-link" onClick={() => setOpen(false)}>
                <span className="dash-link-icon" style={{ color: "var(--muted)" }}><DashIcon name="docs" /></span>
                <span>API docs</span>
              </Link>
              <form action="/api/auth/logout" method="POST">
                <button type="submit" className="dash-link dash-logout-btn">
                  <span className="dash-link-icon" style={{ color: "#fca5a5" }}><DashIcon name="logout" /></span>
                  <span style={{ color: "#fca5a5" }}>Sign out</span>
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}

      <nav className="dash-bottom-nav" aria-label="Mobile quick navigation">
        {bottomTabs.map((t) => {
          const active = isActivePath(pathname, t.href);
          return (
            <Link key={t.href} href={t.href} className={`dash-bottom-item${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
              <DashIcon name={t.icon} size={20} />
              <span>{t.label === "Payment Links" ? "Links" : t.label}</span>
            </Link>
          );
        })}
        <button type="button" className={`dash-bottom-item${moreActive ? " active" : ""}`} onClick={() => setOpen(true)} aria-label="More menu">
          <DashIcon name="menu" size={20} />
          <span>Menu</span>
        </button>
      </nav>
    </>
  );
}
