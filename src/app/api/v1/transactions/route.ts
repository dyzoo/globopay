import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { maskPhone } from "@/lib/settlo";

export async function GET(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "";
  const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50",10) || 50, 1), 100);
  const db = await getDb();
  let sql = `SELECT * FROM transactions WHERE user_id=?`;
  const args: any[] = [auth.userId];
  if (status) { sql += " AND status=?"; args.push(status); }
  sql += " ORDER BY created_at DESC LIMIT ?"; args.push(limit);
  const rows = (await db.prepare(sql).all(...args)) as any[];
  return NextResponse.json({ status:"success", data: rows.map(t => ({
    reference: t.reference, merchant_reference: t.merchant_reference, type: t.type, channel: t.channel,
    status: t.status, amount: t.amount, fee: t.fee, net_amount: t.net_amount, currency: t.currency,
    phone: maskPhone(t.phone||""), customer_name: t.customer_name, provider: "GloboPay/Settlo",
    created_at: t.created_at, updated_at: t.updated_at,
  }))});
}

