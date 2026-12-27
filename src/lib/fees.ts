import { getDb } from "./db";

export async function getFeeSettings() {
  const db = await getDb();
  const rows = (await db.prepare("SELECT key,value FROM settings").all()) as any[];
  const s: Record<string, number> = { collection_fee_percent: 2, collection_fee_flat: 0, payout_fee_percent: 2, payout_fee_flat: 0 };
  for (const r of rows) if (r.key in s) s[r.key] = Number(r.value || 0);
  return s;
}

export function calcFee(amount: number, percent: number, flat: number) {
  const fee = Math.max(0, Math.round((amount * (percent / 100)) + flat));
  const net = Math.max(0, amount - fee);
  return { fee, net };
}
