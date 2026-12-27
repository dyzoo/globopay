import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import getDb, { uid } from "@/lib/db";
import { makeOtp, sendSms, normalizeTzPhone } from "@/lib/sms";
import crypto from "node:crypto";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.status !== "approved") return NextResponse.json({ error: "Account not approved." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const amount = Math.round(Number(body.amount));
  const phone = normalizeTzPhone(String(body.phone || ""));
  const recipient_name = String(body.recipient_name || "").trim();
  const note = String(body.note || "").trim();

  if (!Number.isFinite(amount) || amount < 1000) return NextResponse.json({ error: "Enter a valid amount (min 1,000 TZS)." }, { status: 400 });
  if (!phone || phone.length < 12) return NextResponse.json({ error: "Enter a valid payout phone number." }, { status: 400 });
  if (!recipient_name) return NextResponse.json({ error: "Recipient name is required." }, { status: 400 });

  const db = await getDb();
  const bal = (await db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status='success' AND type='fee' THEN amount ELSE 0 END),0) as available
     FROM transactions WHERE user_id=?`
  ).get(user.id)) as any;
  const available = Number(bal?.available || 0);

  const settingsRows = (await db.prepare("SELECT key,value FROM settings WHERE key IN ('payout_fee_percent','payout_fee_flat')").all()) as any[];
  const s: Record<string,string> = {}; for (const r of settingsRows) s[r.key]=r.value;
  const pct = Number(s.payout_fee_percent || 0);
  const flat = Number(s.payout_fee_flat || 0);
  const fee = Math.round((amount * pct / 100) + flat);
  const totalDeduct = amount + fee;

  if (available < totalDeduct) {
    return NextResponse.json({ error: `Insufficient balance. Available TZS ${available.toLocaleString()}, required TZS ${totalDeduct.toLocaleString()} (including fee TZS ${fee.toLocaleString()}).` }, { status: 400 });
  }

  const otp = makeOtp();
  const codeHash = crypto.createHash("sha256").update(otp + ":" + user.id).digest("hex");
  const otpId = uid();
  const expires = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const payload = JSON.stringify({ amount, phone, recipient_name, note, fee });

  await db.prepare("UPDATE users SET payout_phone=? WHERE id=?").run(phone, user.id);
  await db.prepare(
    `INSERT INTO otps (id,user_id,phone,code_hash,purpose,payload,expires_at) VALUES (?,?,?,?,?,?,?::timestamptz)`
  ).run(otpId, user.id, phone, codeHash, "payout", payload, expires);

  const sendTo = normalizeTzPhone(user.phone);
  const msg = `GloboPay: Your payout OTP is ${otp}. Amount TZS ${amount.toLocaleString()} to ${phone}. Expires in 5 minutes. Do not share this code.`;
  const sms = await sendSms(sendTo, msg);

  return NextResponse.json({
    ok: true,
    otp_id: otpId,
    sent_to: sendTo.replace(/(\d{5})\d+(\d{3})/, "$1***$2"),
    fee,
    total_deduct: totalDeduct,
    sms_sent: sms.ok,
    message: sms.ok ? "OTP sent to your registered phone number." : "OTP created. SMS delivery may be delayed; please try again if not received.",
  });
}
