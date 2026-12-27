import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { verifySettloSignature, mapProviderStatus } from "@/lib/settlo";

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-settlo-signature") || req.headers.get("x-signature") || req.headers.get("x-webhook-signature");
  // Verify if secret configured; if signature header present but invalid, reject.
  if (process.env.SETTLO_WEBHOOK_SECRET) {
    if (sig && !verifySettloSignature(raw, sig)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let payload: any;
  try { payload = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const data = payload?.data || payload || {};
  const reference = String(data.reference || data.transaction_id || data.id || "").trim();
  const merchantRef = String(data.merchant_reference || data.client_reference || "").trim();
  const status = mapProviderStatus(data.status || payload?.status);
  if (!reference && !merchantRef) return NextResponse.json({ ok: true, ignored: true });

  const db = await getDb();
  const tx = (await db.prepare(
    `SELECT id,status FROM transactions WHERE reference=? OR provider_reference=? OR merchant_reference=? ORDER BY created_at DESC LIMIT 1`
  ).get(reference, reference, merchantRef)) as any;

  if (tx) {
    db.prepare("UPDATE transactions SET status=?, provider_reference=COALESCE(?, provider_reference), raw_response=?, updated_at=NOW() WHERE id=?")
      .run(status, reference || null, raw.slice(0,20000), tx.id);
  }

  return NextResponse.json({ ok: true });
}
