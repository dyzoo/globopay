"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  ["Products", "/services"],
  ["Solutions", "/#solutions"],
  ["Developers", "/docs"],
  ["Company", "/about"],
  ["Pricing", "/services#pricing"],
] as const;

export function MobileNav({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="mobile-nav-toggle"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>{open ? "✕" : "☰"}</span>
      </button>
      <div className={`mobile-menu${open ? " is-open" : ""}`}>
        {links.map(([label, href]) => (
          <Link key={label} href={href} className="muted" onClick={() => setOpen(false)}>{label}</Link>
        ))}
        <div className="mobile-menu-actions">
          {signedIn ? (
            <Link href={isAdmin ? "/admin" : "/dashboard"} className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Sign in</Link>
              <Link href="/register" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>Open an account</Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
