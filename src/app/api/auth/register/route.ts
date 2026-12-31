import { NextResponse } from "next/server";
import getDb, { uid, hashPassword } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const rl = rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: `Too many registration attempts. Try again in ${rl.retryAfter}s.` }, { status: 429 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const business_name = String(body.business_name || "").trim();
    const business_type = String(body.business_type || "").trim();
    const tin = String(body.tin || "").trim();
    const brela = String(body.brela || "").trim();
    const nida = String(body.nida || "").trim();
    const business_address = String(body.business_address || "").trim();

    if (!name || !email || !phone || !password) {
      return NextResponse.json({ error: "All required fields must be filled." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json({ error: "Password must be at least 10 characters and include letters and numbers." }, { status: 400 });
    }

    const db = await getDb();
    const exists = await db.prepare("SELECT id FROM users WHERE email=?").get(email);
    if (exists) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });

    const id = uid();
    const password_hash = hashPassword(password);
    await db.prepare(
      `INSERT INTO users (id,name,email,phone,password_hash,role,status,business_name,business_type,tin,brela,nida,business_address)
       VALUES (?,?,?,?,?,'merchant','pending',?,?,?,?,?,?)`
    ).run(id, name, email, phone, password_hash, business_name || null, business_type || null, tin || null, brela || null, nida || null, business_address || null);

    await createSession(id);
    return NextResponse.json({ ok: true, redirect: "/dashboard" });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not create account. Please try again." }, { status: 500 });
  }
}
