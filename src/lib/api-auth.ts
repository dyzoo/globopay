import { NextResponse } from "next/server";
import getDb from "@/lib/db";
import crypto from "node:crypto";

function hashKey(key: string) {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export async function authenticateApiKey(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (!m) return { error: "Missing Authorization bearer token.", status: 401 as const };
  const key = m[1].trim();
  const db = await getDb();
  const row = await db.prepare(
    `SELECT k.id as key_id, k.user_id, u.status, u.role, u.name, u.business_name
     FROM api_keys k JOIN users u ON u.id=k.user_id
     WHERE k.key_hash=? AND k.revoked_at IS NULL`
  ).get(hashKey(key)) as { key_id: string; user_id: string; status: string; role: string; name: string; business_name: string | null } | undefined;
  if (!row) return { error: "Invalid or revoked API key.", status: 401 as const };
  if (row.status !== "approved") return { error: "Merchant account is not approved.", status: 403 as const };
  return { ok: true as const, userId: row.user_id as string, keyId: row.key_id as string };
}

export function unauthorized(message: string, status = 401) {
  return NextResponse.json({ status: "error", code: status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message }, { status });
}
