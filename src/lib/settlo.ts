import crypto from "node:crypto";

const BASE = process.env.SETTLO_BASE_URL || "https://api.settlopay.co.tz/v1";
const API_KEY = process.env.SETTLO_API_KEY || "";

type AnyObj = Record<string, unknown>;

async function settloFetch(path: string, init: RequestInit & { timeoutMs?: number } = {}) {
  const url = `${BASE.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), init.timeoutMs ?? 30000);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      cache: "no-store",
    });
    const text = await res.text();
    let data: AnyObj;
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(t);
  }
}

export function normalizePhone(phone: string): string {
  let p = phone.trim().replace(/[\s\-()]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("0")) p = "255" + p.slice(1);
  if (!p.startsWith("255")) p = "255" + p;
  return p;
}

export function maskPhone(phone: string): string {
  const p = normalizePhone(phone);
  if (p.length < 8) return p;
  return p.slice(0, 5) + "•••" + p.slice(-3);
}

export function detectNetwork(phone: string): string {
  const p = normalizePhone(phone);
  const prefix = p.slice(3, 5); // after 255
  if (["74","75","76"].includes(prefix)) return "Vodacom M-Pesa";
  if (["71","65","67"].includes(prefix)) return "Mixx by Yas";
  if (["78","68","69"].includes(prefix)) return "Airtel Money";
  if (["62"].includes(prefix)) return "Halotel HaloPesa";
  return "Mobile Money";
}

export function makeReference(prefix = "GP") {
  const d = new Date();
  const ymd = d.toISOString().slice(0,10).replace(/-/g,"");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${ymd}-${rand}`;
}

export function calcCollectionFee(amount: number, channel: "mobile_money"|"card" = "mobile_money") {
  const rate = channel === "card" ? 0.05 : 0.02;
  const fee = Math.round(amount * rate);
  return { fee, net: amount - fee };
}

export function disburseFee(amount: number): number {
  if (amount <= 51999) return 3000;
  if (amount <= 110999) return 5000;
  if (amount <= 300999) return 7500;
  return 10000;
}

export type CollectInput = {
  amount: number;
  phone: string;
  customer_name: string;
  customer_email?: string;
  merchant_reference?: string;
  description?: string;
  idempotencyKey?: string;
};

export async function collect(input: CollectInput) {
  const body = {
    amount: input.amount,
    phone: normalizePhone(input.phone),
    customer_name: input.customer_name,
    customer_email: input.customer_email || undefined,
    merchant_reference: input.merchant_reference || undefined,
    description: input.description || undefined,
    currency: "TZS",
    callback_url: `${process.env.APP_URL || ""}/api/webhooks/settlo`,
  };
  return settloFetch("/collect", {
    method: "POST",
    body: JSON.stringify(body),
    headers: input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {},
  });
}

export type DisburseInput = {
  amount: number;
  phone: string;
  recipient_name: string;
  merchant_reference?: string;
  note?: string;
  idempotencyKey?: string;
};

export async function disburse(input: DisburseInput) {
  const body = {
    amount: input.amount,
    phone: normalizePhone(input.phone),
    recipient_name: input.recipient_name,
    merchant_reference: input.merchant_reference || undefined,
    note: input.note || undefined,
    currency: "TZS",
    callback_url: `${process.env.APP_URL || ""}/api/webhooks/settlo`,
  };
  return settloFetch("/disburse", {
    method: "POST",
    body: JSON.stringify(body),
    headers: input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {},
  });
}

export async function getStatus(reference: string) {
  return settloFetch("/status", {
    method: "POST",
    body: JSON.stringify({ reference }),
  });
}

export async function getBalance() {
  // try common patterns
  const r = await settloFetch("/balance", { method: "GET" });
  if (r.ok) return r;
  return settloFetch("/wallet/balance", { method: "GET" });
}

export function verifySettloSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.SETTLO_WEBHOOK_SECRET || "";
  if (!secret || !header) return false;
  // Support "t=...,v1=..." format
  const parts = Object.fromEntries(header.split(",").map(p => {
    const i = p.indexOf("=");
    return i === -1 ? [p.trim(), ""] : [p.slice(0,i).trim(), p.slice(i+1).trim()];
  }));
  if (parts.t && parts.v1) {
    const ts = Number(parts.t);
    if (!Number.isFinite(ts) || Math.abs(Date.now()/1000 - ts) > 300) return false;
    const expected = crypto.createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
    } catch { return false; }
  }
  // Fallback: plain HMAC of body
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = header.trim();
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(given));
  } catch { return false; }
}

export function mapProviderStatus(raw: unknown): "pending"|"processing"|"success"|"failed"|"cancelled"|"expired" {
  const s = String(raw || "").toLowerCase();
  if (["success","successful","completed","paid","complete"].includes(s)) return "success";
  if (["failed","error","declined","rejected"].includes(s)) return "failed";
  if (["cancelled","canceled"].includes(s)) return "cancelled";
  if (["expired","timeout","timed_out"].includes(s)) return "expired";
  if (["processing","in_progress"].includes(s)) return "processing";
  return "pending";
}
