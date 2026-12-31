import { NextResponse } from "next/server";
import { authenticateApiKey, unauthorized } from "@/lib/api-auth";
import { getBalance } from "@/lib/fees";

export async function GET(req: Request) {
  const auth = await authenticateApiKey(req);
  if ("error" in auth) return unauthorized(auth.error ?? "Unauthorized", auth.status);
  const bal = await getBalance(auth.userId);
  return NextResponse.json({
    status: "success",
    data: {
      currency: "TZS",
      available: bal.available,
      pending_settlement: bal.pending_settlement,
      total_collected: bal.total_collected,
    },
  });
}
