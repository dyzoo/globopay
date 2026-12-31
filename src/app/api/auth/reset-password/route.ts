import { NextResponse } from "next/server";
import getDb, { hashPassword } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import crypto from "node:crypto";

export async function POST(req: Request) {
  const rl = rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: `Too many attempts. Try again in ${rl.retryAfter}s.` }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();
  const password = String(body.password || "");

  if (!email || !code || !password) {
    return NextResponse.json({ error: "Email, code, and new password are required." }, { status: 400 });
  }
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return NextResponse.json({ error: "Password must be at least 10 characters and include letters and numbers." }, { status: 400 });
  }

  const db = await getDb();
  const user = (await db.prepare("SELECT id FROM users WHERE email=?").get(email)) as { id: string } | undefined;
  if (!user) return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });

  const otp = (await db.prepare(
    "SELECT * FROM otps WHERE user_id=? AND purpose='password_reset' AND used_at IS NULL ORDER BY created_at DESC LIMIT 1"
  ).get(user.id)) as { id: string; code_hash: string; expires_at: string } | undefined;
  if (!otp || new Date(otp.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });
  }

  const codeHash = crypto.createHash("sha256").update(code + ":" + user.id).digest("hex");
  if (codeHash !== otp.code_hash) {
    return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });
  }

  await db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(hashPassword(password), user.id);
  await db.prepare("UPDATE otps SET used_at=NOW() WHERE id=?").run(otp.id);
  await db.prepare("DELETE FROM sessions WHERE user_id=?").run(user.id);

  return NextResponse.json({ ok: true, message: "Password updated. Please sign in with your new password." });
}
