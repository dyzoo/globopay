import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { maskPhone } from "@/lib/settlo";

export async function GET(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  const url = new URL(req.url);
  const status = (url.searchParams.get("status") || "").trim();
  const type = (url.searchParams.get("type") || "").trim();
  const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50",10) || 50, 1), 100);
  const offset = Math.max(parseInt(url.searchParams.get("offset") || "0",10) || 0, 0);
  const db = await getDb();
  let where = "WHERE user_id=?";
  const args: (string | number)[] = [auth.userId];
  if (status) { where += " AND status=?"; args.push(status); }
  if (type) { where += " AND type=?"; args.push(type); }

  const totalRow = (await db.prepare(`SELECT COUNT(*) as c FROM transactions ${where}`).get(...args)) as { c: number | string } | undefined;
  const rows = (await db.prepare(`SELECT * FROM transactions ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, limit, offset)) as Record<string, unknown>[];

  return NextResponse.json({
    status: "success",
    meta: { limit, offset, total: Number(totalRow?.c || 0) },
    data: rows.map(t => ({
      reference: t.reference, merchant_reference: t.merchant_reference, type: t.type, channel: t.channel,
      status: t.status, amount: t.amount, fee: t.fee, net_amount: t.net_amount, currency: t.currency,
      phone: maskPhone(String(t.phone||"")), customer_name: t.customer_name, provider: "GloboPay/Settlo",
      created_at: t.created_at, updated_at: t.updated_at,
    }))
  });
}
