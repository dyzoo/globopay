import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { verifySettloSignature, mapProviderStatus } from "@/lib/settlo";
import { deliverMerchantWebhook } from "@/lib/webhooks";

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-settlo-signature") || req.headers.get("x-signature") || req.headers.get("x-webhook-signature");

  const secretConfigured = Boolean(process.env.SETTLO_WEBHOOK_SECRET);
  const signatureValid = sig ? verifySettloSignature(raw, sig) : false;

  if (secretConfigured && (!sig || !signatureValid)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const data = (payload?.data as Record<string, unknown>) || payload || {};
  const reference = String(data.reference || data.transaction_id || data.id || "").trim();
  const merchantRef = String(data.merchant_reference || data.client_reference || "").trim();
  const status = mapProviderStatus(data.status || payload?.status);

  const db = await getDb();
  if (!reference && !merchantRef) return NextResponse.json({ ok: true, ignored: true });

  await db.prepare(
    `INSERT INTO webhook_events (id,provider,reference,merchant_reference,status,signature_valid,payload)
     VALUES (?,?,?,?,?,?,?)`
  ).run(uid(), "settlo", reference || null, merchantRef || null, status, signatureValid ? 1 : 0, raw.slice(0, 20000));

  const tx = (await db.prepare(
    `SELECT * FROM transactions WHERE reference=? OR provider_reference=? OR merchant_reference=? ORDER BY created_at DESC LIMIT 1`
  ).get(reference, reference, merchantRef)) as Record<string, unknown> | undefined;

  if (tx) {
    await db.prepare("UPDATE transactions SET status=?, provider_reference=COALESCE(?, provider_reference), raw_response=?, updated_at=NOW() WHERE id=?")
      .run(status, reference || null, raw.slice(0, 20000), tx.id as string);
    if (tx.status !== status) {
      const updated = { ...tx, status };
      await deliverMerchantWebhook(String(tx.user_id), tx.type === "payout" ? "payout.updated" : "payment.updated", updated);
    }
  }

  return NextResponse.json({ ok: true, matched: Boolean(tx), status });
}
