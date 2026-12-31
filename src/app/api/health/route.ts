import { NextResponse } from "next/server";
import getDb from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();
    await db.prepare("SELECT 1 as ok").get();
    return NextResponse.json({ ok: true, service: "globopay", db: "up", time: new Date().toISOString() });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, service: "globopay", db: "down", error: msg }, { status: 500 });
  }
}
