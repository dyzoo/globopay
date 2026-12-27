import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import getDb, { uid } from "@/lib/db";
import crypto from "node:crypto";
import { disburse, mapProviderStatus, makeReference, normalizePhone } from "@/lib/settlo";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.status !== "approved") return NextResponse.json({ error: "Account not approved." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const otp_id = String(body.otp_id || "");
  const code = String(body.code || "").trim();
  if (!otp_id || !code) return NextResponse.json({ error: "OTP code is required." }, { status: 400 });

  const db = await getDb();
  const otp = (await db.prepare(
    `SELECT * FROM otps WHERE id=? AND user_id=? AND purpose='payout'`
  ).get(otp_id, user.id)) as any;
  if (!otp) return NextResponse.json({ error: "Invalid OTP session." }, { status: 400 });
  if (otp.used_at) return NextResponse.json({ error: "OTP already used." }, { status: 400 });
  if (new Date(otp.expires_at).getTime() < Date.now()) return NextResponse.json({ error: "OTP expired. Request a new one." }, { status: 400 });

  const codeHash = crypto.createHash("sha256").update(code + ":" + user.id).digest("hex");
  if (codeHash !== otp.code_hash) return NextResponse.json({ error: "Invalid OTP code." }, { status: 400 });

  const payload = JSON.parse(otp.payload || "{}");
  const amount = Math.round(Number(payload.amount));
  const phone = normalizePhone(String(payload.phone));
  const recipient_name = String(payload.recipient_name || "");
  const note = String(payload.note || "");
  const fee = Math.round(Number(payload.fee || 0));

  // recheck balance
  const bal = (await db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount + fee ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status='success' AND type='fee' THEN amount ELSE 0 END),0) as available
     FROM transactions WHERE user_id=?`
  ).get(user.id)) as any;
  const available = Number(bal?.available || 0);
  const totalDeduct = amount + fee;
  if (available < totalDeduct) return NextResponse.json({ error: "Insufficient balance." }, { status: 400 });

  // mark otp used
  await db.prepare("UPDATE otps SET used_at=NOW() WHERE id=?").run(otp_id);

  // call settlo disburse
  const reference = makeReference("GP-PAYOUT");
  let providerStatus = "pending";
  let providerReference: string | null = null;
  let raw: any = null;
  let providerMessage = "Payout submitted.";
  let ok = false;
  try {
    const r = await disburse({ amount, phone, recipient_name, merchant_reference: reference, note: note || undefined, idempotencyKey: otp_id });
    raw = r.data;
    const d: any = r.data?.data || r.data || {};
    providerReference = d.reference || d.transaction_id || d.id || reference;
    providerStatus = mapProviderStatus(d.status || r.data?.status || (r.ok ? "pending" : "failed"));
    providerMessage = (r.data?.message as string) || providerMessage;
    if (!r.ok && providerStatus === "pending") providerStatus = "failed";
    ok = r.ok || providerStatus !== "failed";
  } catch (e: any) {
    raw = { error: String(e?.message || e) };
    providerStatus = "failed";
    providerMessage = "Could not reach payment provider.";
  }

  const id = uid();
  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO transactions (id,user_id,type,channel,reference,merchant_reference,amount,fee,net_amount,currency,phone,customer_name,status,provider_reference,note,raw_response,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, user.id, "payout", "mobile_money", providerReference || reference, reference, amount, fee, amount, "TZS", phone, recipient_name, providerStatus, providerReference || null, note || "Wallet payout", JSON.stringify(raw).slice(0,20000), now, now);

  return NextResponse.json({ ok, message: providerMessage, reference: providerReference || reference, status: providerStatus, fee });
}
