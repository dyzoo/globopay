import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";

export async function GET(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  const db = await getDb();
  const row = (await db.prepare(
    `SELECT
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount + fee ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status='success' AND type='fee' THEN amount ELSE 0 END),0) as available,
      COALESCE(SUM(CASE WHEN status='pending' AND type='collection' THEN net_amount ELSE 0 END),0) as pending_settlement,
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0) as total_collected
     FROM transactions WHERE user_id=?`
  ).get(auth.userId)) as any;
  return NextResponse.json({
    status: "success",
    data: {
      currency: "TZS",
      available: Number(row.available || 0),
      pending_settlement: Number(row.pending_settlement || 0),
      total_collected: Number(row.total_collected || 0),
    },
  });
}
