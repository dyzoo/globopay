import crypto from "node:crypto";
import getDb from "./db";

export async function deliverMerchantWebhook(userId: string, event: string, tx: Record<string, unknown>) {
  try {
    const db = await getDb();
    const u = (await db.prepare("SELECT webhook_url, webhook_secret, status FROM users WHERE id=?").get(userId)) as
      { webhook_url?: string | null; webhook_secret?: string | null; status?: string } | undefined;
    if (!u || u.status !== "approved" || !u.webhook_url) return;
    const url = new URL(u.webhook_url);
    if (url.protocol !== "https:" && url.protocol !== "http:") return;

    const body = JSON.stringify({
      id: crypto.randomUUID(),
      event,
      created_at: new Date().toISOString(),
      data: {
        reference: tx.reference,
        merchant_reference: tx.merchant_reference,
        type: tx.type,
        status: tx.status,
        amount: tx.amount,
        fee: tx.fee,
        net_amount: tx.net_amount,
        currency: tx.currency,
      },
    });

    const headers: Record<string, string> = { "Content-Type": "application/json", "User-Agent": "GloboPay-Webhooks/1.0" };
    if (u.webhook_secret) {
      const t = Math.floor(Date.now() / 1000);
      const v1 = crypto.createHmac("sha256", u.webhook_secret).update(`${t}.${body}`).digest("hex");
      headers["X-GloboPay-Signature"] = `t=${t},v1=${v1}`;
      headers["X-Webhook-Signature"] = headers["X-GloboPay-Signature"];
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      await fetch(url.toString(), { method: "POST", headers, body, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // delivery failures are non-fatal to payment processing
  }
}
