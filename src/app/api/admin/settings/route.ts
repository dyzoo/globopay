import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import getDb from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = await getDb();
  const rows = (await db.prepare("SELECT key,value FROM settings").all()) as { key: string; value: string }[];
  const out: Record<string,string> = {};
  for (const r of rows) out[r.key] = r.value;
  return NextResponse.json({ settings: out });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const allowed = ["collection_fee_percent","collection_fee_flat","payout_fee_percent","payout_fee_flat"];
  const db = await getDb();
  for (const k of allowed) {
    if (body[k] !== undefined) {
      const v = String(Number(body[k]));
      if (!Number.isFinite(Number(v)) || Number(v) < 0) continue;
      await db.prepare(`INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value=excluded.value`).run(k, v);
    }
  }
  return NextResponse.json({ ok: true });
}
