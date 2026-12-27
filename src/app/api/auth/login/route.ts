import { NextResponse } from "next/server";
import getDb, { verifyPassword } from "@/lib/db";
import { createSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });

    const db = await getDb();
    const user = await db.prepare("SELECT id,password_hash,role,status FROM users WHERE email=?").get(email) as
      { id: string; password_hash: string; role: string; status: string } | undefined;
    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await createSession(user.id);
    const redirect = user.role === "admin" ? "/admin" : "/dashboard";
    return NextResponse.json({ ok: true, redirect });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not sign in. Please try again." }, { status: 500 });
  }
}
