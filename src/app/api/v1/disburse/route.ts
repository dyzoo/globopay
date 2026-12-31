import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { disburse, normalizePhone, maskPhone, makeReference, mapProviderStatus } from "@/lib/settlo";
import { getFeeSettings, calcPayout, getBalance } from "@/lib/fees";

export async function POST(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"Invalid JSON body." }, { status: 400 }); }

  const amount = Number(body.amount);
  const phone = String(body.phone || "").trim();
  const recipient_name = String(body.recipient_name || "").trim();
  const merchant_reference = body.merchant_reference ? String(body.merchant_reference) : null;
  const note = body.note ? String(body.note) : null;
  const idempotencyKey = req.headers.get("idempotency-key") || "";

  if (!Number.isFinite(amount) || amount < 1000 || amount > 10000000) {
    return NextResponse.json({ status:"error", code:"INVALID_AMOUNT", message:"Amount must be between 1,000 and 10,000,000 TZS." }, { status: 400 });
  }
  if (!phone) return NextResponse.json({ status:"error", code:"INVALID_PHONE", message:"phone is required." }, { status: 400 });
  if (!recipient_name) return NextResponse.json({ status:"error", code:"INVALID_REQUEST", message:"recipient_name is required." }, { status: 400 });
  if (!idempotencyKey) return NextResponse.json({ status:"error", code:"IDEMPOTENCY_KEY_REQUIRED", message:"Idempotency-Key header is required." }, { status: 400 });

  const db = await getDb();
  const existing = (await db.prepare("SELECT * FROM transactions WHERE user_id=? AND merchant_reference=? AND type='payout' LIMIT 1")
    .get(auth.userId, merchant_reference || idempotencyKey)) as Record<string, unknown> | undefined;
  if (existing) return NextResponse.json({ status:"success", message:"Existing disbursement returned (idempotent).", data: formatTx(existing) }, { status: 200 });

  const fees = await getFeeSettings();
  const { fee, totalDeduct } = calcPayout(Math.round(amount), fees);
  const bal = await getBalance(auth.userId);
  if (bal.available < totalDeduct) {
    return NextResponse.json({ status:"error", code:"INSUFFICIENT_BALANCE", message:`Insufficient available balance. Available: TZS ${bal.available.toLocaleString()}, required: TZS ${totalDeduct.toLocaleString()} (including fee TZS ${fee.toLocaleString()}).` }, { status: 402 });
  }

  const normPhone = normalizePhone(phone);
  const reference = makeReference("GP-PAYOUT");

  let providerStatus = "pending";
  let providerReference: string | null = null;
  let raw: unknown = null;
  let httpOk = false;
  let providerMessage = "Disbursement submitted.";
  try {
    const r = await disburse({ amount: Math.round(amount), phone: normPhone, recipient_name, merchant_reference: merchant_reference || idempotencyKey, note: note || undefined, idempotencyKey });
    httpOk = r.ok;
    raw = r.data;
    const d = (r.data?.data || r.data || {}) as Record<string, unknown>;
    providerReference = String(d.reference || d.transaction_id || d.id || reference);
    providerStatus = mapProviderStatus(d.status || r.data?.status || (r.ok ? "pending" : "failed"));
    providerMessage = (r.data?.message as string) || providerMessage;
    if (!r.ok && providerStatus === "pending") providerStatus = "failed";
  } catch (e: unknown) {
    raw = { error: e instanceof Error ? e.message : String(e) };
    providerStatus = "failed";
    providerMessage = "Could not reach payment provider.";
  }

  const id = uid();
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO transactions (id,user_id,type,channel,reference,merchant_reference,amount,fee,net_amount,currency,phone,customer_name,status,provider_reference,note,raw_response,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, auth.userId, "payout", "mobile_money", providerReference || reference, merchant_reference || idempotencyKey, Math.round(amount), fee, Math.round(amount), "TZS", normPhone, recipient_name, providerStatus, providerReference || null, note, JSON.stringify(raw).slice(0,20000), now, now);

  const tx = (await db.prepare("SELECT * FROM transactions WHERE id=?").get(id)) as Record<string, unknown>;
  return NextResponse.json({ status: httpOk || providerStatus !== "failed" ? "success" : "error", message: providerMessage, data: formatTx(tx) }, { status: httpOk ? 202 : 502 });
}

function formatTx(t: Record<string, unknown>) {
  return {
    reference: t.reference,
    merchant_reference: t.merchant_reference,
    status: t.status,
    amount: t.amount,
    fee: t.fee,
    net_amount: t.net_amount,
    currency: t.currency,
    recipient_name: t.customer_name,
    phone: maskPhone(String(t.phone || "")),
    provider: "GloboPay/Settlo",
    provider_reference: t.provider_reference,
    note: t.note,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}
