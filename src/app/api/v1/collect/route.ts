import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { collect, normalizePhone, maskPhone, makeReference, mapProviderStatus } from "@/lib/settlo";
import { getFeeSettings, calcFee } from "@/lib/fees";

export async function POST(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"Invalid JSON body." }, { status: 400 }); }

  const amount = Number(body.amount);
  const phone = String(body.phone || "").trim();
  const customer_name = String(body.customer_name || "").trim();
  const customer_email = body.customer_email ? String(body.customer_email) : null;
  const merchant_reference = body.merchant_reference ? String(body.merchant_reference) : null;
  const description = body.description ? String(body.description) : null;
  const idempotencyKey = req.headers.get("idempotency-key") || "";

  if (!Number.isFinite(amount) || amount < 100 || amount > 50000000) {
    return NextResponse.json({ status:"error", code:"INVALID_AMOUNT", message:"Amount must be a whole number between 100 and 50,000,000 TZS." }, { status: 400 });
  }
  if (!phone) return NextResponse.json({ status:"error", code:"INVALID_PHONE", message:"Phone number is required." }, { status: 400 });
  if (!customer_name) return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"customer_name is required." }, { status: 400 });
  if (!idempotencyKey) return NextResponse.json({ status:"error", code:"IDEMPOTENCY_KEY_REQUIRED", message:"Idempotency-Key header is required." }, { status: 400 });

  const db = await getDb();
  const existing = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND merchant_reference=? AND type='collection' ORDER BY created_at DESC LIMIT 1")
    .get(auth.userId, merchant_reference || idempotencyKey)) as Record<string, unknown> | undefined;
  if (existing) {
    return NextResponse.json({ status:"success", message:"Existing transaction returned (idempotent).", data: formatTx(existing) }, { status: 200 });
  }

  const reference = makeReference("GP");
  const fees = await getFeeSettings();
  const { fee, net } = calcFee(Math.round(amount), fees.collection_fee_percent, fees.collection_fee_flat);
  const normPhone = normalizePhone(phone);

  let providerStatus = "pending";
  let providerReference: string | null = null;
  let raw: unknown = null;
  let httpOk = false;
  let providerMessage = "Payment request sent to the customer. Await confirmation.";
  try {
    const r = await collect({ amount: Math.round(amount), phone: normPhone, customer_name, customer_email: customer_email || undefined, merchant_reference: merchant_reference || idempotencyKey, description: description || undefined, idempotencyKey });
    httpOk = r.ok;
    raw = r.data;
    const d = (r.data?.data || r.data || {}) as Record<string, unknown>;
    providerReference = String(d.reference || d.transaction_id || d.id || d.provider_reference || reference);
    providerStatus = mapProviderStatus(d.status || r.data?.status || (r.ok ? "pending" : "failed"));
    providerMessage = (r.data?.message as string) || providerMessage;
    if (!r.ok && providerStatus === "pending") providerStatus = "failed";
  } catch (e: unknown) {
    raw = { error: e instanceof Error ? e.message : String(e) };
    providerStatus = "failed";
    providerMessage = "Could not reach payment provider. Please try again.";
  }

  const id = uid();
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO transactions (id,user_id,type,channel,reference,merchant_reference,amount,fee,net_amount,currency,phone,customer_name,customer_email,status,provider_reference,note,raw_response,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, auth.userId, "collection", "mobile_money", providerReference || reference, merchant_reference || idempotencyKey, Math.round(amount), fee, net, "TZS", normPhone, customer_name, customer_email, providerStatus, providerReference || null, description, JSON.stringify(raw).slice(0, 20000), now, now);

  const tx = (await db.prepare("SELECT * FROM transactions WHERE id=?").get(id)) as Record<string, unknown>;
  return NextResponse.json({ status: httpOk || providerStatus !== "failed" ? "success" : "error", message: providerMessage, data: formatTx(tx) }, { status: httpOk ? 202 : 502 });
}

function formatTx(t: Record<string, unknown>) {
  return {
    reference: t.reference,
    merchant_reference: t.merchant_reference,
    source: "api",
    type: t.type,
    status: t.status,
    amount: t.amount,
    fee: t.fee,
    net_amount: t.net_amount,
    currency: t.currency,
    phone: maskPhone(String(t.phone || "")),
    provider: "GloboPay/Settlo",
    provider_reference: t.provider_reference,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}
