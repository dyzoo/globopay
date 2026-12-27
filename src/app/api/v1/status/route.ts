import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { getStatus, mapProviderStatus, maskPhone } from "@/lib/settlo";

export async function POST(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"Invalid JSON body." }, { status: 400 }); }
  const ref = String(body.reference || "").trim();
  if (!ref) return NextResponse.json({ status:"error", code:"REFERENCE_REQUIRED", message:"reference is required." }, { status: 400 });

  const db = await getDb();
  const tx = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND (reference=? OR merchant_reference=?) ORDER BY created_at DESC LIMIT 1").get(auth.userId, ref, ref)) as any;
  if (!tx) return NextResponse.json({ status:"error", code:"PAYMENT_NOT_FOUND", message:"Transaction not found." }, { status: 404 });

  // If not final, poll provider
  const finals = ["success","failed","cancelled","expired"];
  if (!finals.includes(tx.status)) {
    try {
      const r = await getStatus(tx.reference);
      const d: any = r.data?.data || r.data || {};
      const mapped = mapProviderStatus(d.status || r.data?.status);
      if (mapped && mapped !== tx.status) {
        db.prepare("UPDATE transactions SET status=?, provider_reference=COALESCE(?, provider_reference), raw_response=?, updated_at=NOW() WHERE id=?")
          .run(mapped, d.provider_reference || d.reference || null, JSON.stringify(r.data).slice(0,20000), tx.id);
        tx.status = mapped;
        tx.updated_at = new Date().toISOString();
      }
    } catch { /* keep local status */ }
  }

  return NextResponse.json({ status:"success", data: {
    reference: tx.reference, merchant_reference: tx.merchant_reference, type: tx.type,
    status: tx.status, amount: tx.amount, fee: tx.fee, net_amount: tx.net_amount,
    currency: tx.currency, phone: maskPhone(tx.phone||""), provider: "GloboPay/Settlo",
    provider_reference: tx.provider_reference, created_at: tx.created_at, updated_at: tx.updated_at,
  }});
}

