import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { collect, normalizePhone, makeReference, mapProviderStatus } from "@/lib/settlo";
import { getFeeSettings, calcCollection } from "@/lib/fees";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }

  const slug = String(body.slug || "").trim();
  const amount = Number(body.amount);
  const phone = String(body.phone || "").trim();
  const customer_name = String(body.customer_name || "").trim();
  const idempotencyKey = String(body.idempotency_key || "").trim() || `link-${slug}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

  if (!slug || !phone || !customer_name || !Number.isFinite(amount)) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const db = await getDb();
  const link = (await db.prepare(
    `SELECT l.*, u.status as merchant_status FROM payment_links l JOIN users u ON u.id=l.user_id WHERE l.slug=?`
  ).get(slug)) as Record<string, unknown> | undefined;
  if (!link || !Number(link.active) || link.merchant_status !== "approved") {
    return NextResponse.json({ error: "This payment link is not available." }, { status: 404 });
  }

  const finalAmount = link.amount ? Number(link.amount) : Math.round(amount);
  if (!Number.isFinite(finalAmount) || finalAmount < 100) {
    return NextResponse.json({ error: "Invalid amount." }, { status: 400 });
  }

  const normPhone = normalizePhone(phone);
  const fees = await getFeeSettings();
  const { fee, net } = calcCollection(finalAmount, fees);
  const reference = makeReference("GP-LINK");

  let providerStatus = "pending";
  let providerReference: string | null = null;
  let raw: unknown = null;
  let providerMessage = "Payment request sent. Check your phone to confirm with your PIN.";
  try {
    const r = await collect({ amount: finalAmount, phone: normPhone, customer_name, merchant_reference: reference, description: `Payment link: ${link.title}`, idempotencyKey });
    raw = r.data;
    const d = (r.data?.data || r.data || {}) as Record<string, unknown>;
    providerReference = String(d.reference || d.transaction_id || d.id || reference);
    providerStatus = mapProviderStatus(d.status || r.data?.status || (r.ok ? "pending" : "failed"));
    providerMessage = (r.data?.message as string) || providerMessage;
    if (!r.ok && providerStatus === "pending") providerStatus = "failed";
  } catch (e: unknown) {
    raw = { error: e instanceof Error ? e.message : String(e) };
    providerStatus = "failed";
    providerMessage = "Could not reach the payment provider. Please try again.";
  }

  const id = uid();
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO transactions (id,user_id,type,channel,reference,merchant_reference,amount,fee,net_amount,currency,phone,customer_name,status,provider_reference,note,raw_response,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, link.user_id as string, "collection", "mobile_money", providerReference || reference, reference, finalAmount, fee, net, "TZS", normPhone, customer_name, providerStatus, providerReference || null, `Payment link: ${link.title}`, JSON.stringify(raw).slice(0,20000), now, now);

  const ok = providerStatus !== "failed";
  return NextResponse.json({ ok, message: providerMessage, reference: providerReference || reference, status: providerStatus }, { status: ok ? 202 : 502 });
}

