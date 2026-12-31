import { NextResponse } from "next/server";
import getDb, { uid } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const rl = rateLimit(`contact:${clientIp(req)}`, 5, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: `Too many messages. Please try again in ${rl.retryAfter}s.` }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Name, email, and message are required." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const db = await getDb();
  await db.prepare(
    "INSERT INTO contact_messages (id,name,email,subject,message) VALUES (?,?,?,?,?)"
  ).run(uid(), name, email, subject || null, message.slice(0, 5000));

  return NextResponse.json({ ok: true, message: "Message received. We will get back to you soon." });
}
