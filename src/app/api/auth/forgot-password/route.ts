import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { makeOtp, sendSms, normalizeTzPhone } from "@/lib/sms";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import crypto from "node:crypto";

export async function POST(req: Request) {
  const rl = rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: `Too many requests. Try again in ${rl.retryAfter}s.` }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  if (!email) return NextResponse.json({ error: "Email is required." }, { status: 400 });

  const db = await getDb();
  const user = (await db.prepare("SELECT id,phone FROM users WHERE email=?").get(email)) as { id: string; phone: string } | undefined;

  if (user) {
    const otp = makeOtp();
    const codeHash = crypto.createHash("sha256").update(otp + ":" + user.id).digest("hex");
    const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    await db.prepare("UPDATE otps SET used_at=NOW() WHERE user_id=? AND purpose='password_reset' AND used_at IS NULL").run(user.id);
    await db.prepare(
      `INSERT INTO otps (id,user_id,phone,code_hash,purpose,expires_at) VALUES (?,?,?,?,'password_reset',?::timestamptz)`
    ).run(uid(), user.id, normalizeTzPhone(user.phone), codeHash, expires);
    await sendSms(normalizeTzPhone(user.phone), `GloboPay: Your password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this message.`);
  }

  return NextResponse.json({ ok: true, message: "If an account exists for that email, a reset code has been sent by SMS." });
}
