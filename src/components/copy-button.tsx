"use client";
import { useEffect, useRef, useState } from "react";
import { DashIcon } from "@/components/dash-nav";

export function CopyButton({ text, label = "Copy", className = "btn btn-outline btn-sm" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={copy} className={className} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <DashIcon name={copied ? "check" : "copy"} size={14} />
      {copied ? "Copied" : label}
    </button>
  );
}

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [fallbackCopied, setFallbackCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: `${title} - pay securely with GloboPay`, url });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setFallbackCopied(true);
      setTimeout(() => setFallbackCopied(false), 2000);
    } catch {}
  }

  return (
    <button type="button" onClick={share} className="btn btn-outline btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <DashIcon name={fallbackCopied ? "check" : "share"} size={14} />
      {fallbackCopied ? "Copied" : "Share"}
    </button>
  );
}
