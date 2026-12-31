import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { getStatus, mapProviderStatus, maskPhone } from "@/lib/settlo";
import { deliverMerchantWebhook } from "@/lib/webhooks";

export async function POST(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"Invalid JSON body." }, { status: 400 }); }
  const ref = String(body.reference || "").trim();
  if (!ref) return NextResponse.json({ status:"error", code:"REFERENCE_REQUIRED", message:"reference is required." }, { status: 400 });

  const db = await getDb();
  const tx = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND (reference=? OR merchant_reference=?) ORDER BY created_at DESC LIMIT 1").get(auth.userId, ref, ref)) as Record<string, unknown> | undefined;
  if (!tx) return NextResponse.json({ status:"error", code:"PAYMENT_NOT_FOUND", message:"Transaction not found." }, { status: 404 });

  const finals = ["success","failed","cancelled","expired"];
  if (!finals.includes(String(tx.status))) {
    try {
      const r = await getStatus(String(tx.reference));
      const d = (r.data?.data as Record<string, unknown>) || r.data || {};
      const mapped = mapProviderStatus(d.status || r.data?.status);
      if (mapped && mapped !== tx.status) {
        await db.prepare("UPDATE transactions SET status=?, provider_reference=COALESCE(?, provider_reference), raw_response=?, updated_at=NOW() WHERE id=?")
          .run(mapped, (d.provider_reference || d.reference || null) as string | null, JSON.stringify(r.data).slice(0,20000), tx.id as string);
        tx.status = mapped;
        tx.updated_at = new Date().toISOString();
        await deliverMerchantWebhook(auth.userId, "payment.updated", tx);
      }
    } catch { /* keep local status */ }
  }

  return NextResponse.json({ status:"success", data: {
    reference: tx.reference, merchant_reference: tx.merchant_reference, type: tx.type,
    status: tx.status, amount: tx.amount, fee: tx.fee, net_amount: tx.net_amount,
    currency: tx.currency, phone: maskPhone(String(tx.phone || "")), provider: "GloboPay/Settlo",
    provider_reference: tx.provider_reference, created_at: tx.created_at, updated_at: tx.updated_at,
  }});
}
