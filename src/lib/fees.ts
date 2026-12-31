import { getDb } from "./db";

export type FeeSettings = {
  collection_fee_percent: number;
  collection_fee_flat: number;
  payout_fee_percent: number;
  payout_fee_flat: number;
};

const DEFAULTS: FeeSettings = {
  collection_fee_percent: 2,
  collection_fee_flat: 0,
  payout_fee_percent: 2,
  payout_fee_flat: 0,
};

export async function getFeeSettings(): Promise<FeeSettings> {
  const db = await getDb();
  const rows = (await db.prepare("SELECT key,value FROM settings").all()) as { key: string; value: string }[];
  const s: FeeSettings = { ...DEFAULTS };
  for (const r of rows) {
    if (r.key in s) s[r.key as keyof FeeSettings] = Number(r.value || 0);
  }
  return s;
}

export function calcFee(amount: number, percent: number, flat: number) {
  const fee = Math.max(0, Math.round((amount * (percent / 100)) + flat));
  const net = Math.max(0, amount - fee);
  return { fee, net };
}

export function calcCollection(amount: number, fees: FeeSettings) {
  return calcFee(amount, fees.collection_fee_percent, fees.collection_fee_flat);
}

export function calcPayout(amount: number, fees: FeeSettings) {
  const { fee } = calcFee(amount, fees.payout_fee_percent, fees.payout_fee_flat);
  return { fee, totalDeduct: amount + fee };
}

export async function getBalance(userId: string) {
  const db = await getDb();
  const row = (await db.prepare(
    `SELECT
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount + fee ELSE 0 END),0)
      - COALESCE(SUM(CASE WHEN status='success' AND type='fee' THEN amount ELSE 0 END),0) as available,
      COALESCE(SUM(CASE WHEN status IN ('pending','processing') AND type='collection' THEN net_amount ELSE 0 END),0) as pending_settlement,
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN amount ELSE 0 END),0) as total_collected,
      COALESCE(SUM(CASE WHEN status='success' AND type='collection' THEN net_amount ELSE 0 END),0) as net_collected,
      COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN amount ELSE 0 END),0) as total_payouts,
      COALESCE(SUM(CASE WHEN status IN ('success','pending','processing') AND type='payout' THEN fee ELSE 0 END),0) as payout_fees
     FROM transactions WHERE user_id=?`
  ).get(userId)) as Record<string, string | number>;
  return {
    available: Number(row.available || 0),
    pending_settlement: Number(row.pending_settlement || 0),
    total_collected: Number(row.total_collected || 0),
    net_collected: Number(row.net_collected || 0),
    total_payouts: Number(row.total_payouts || 0),
    payout_fees: Number(row.payout_fees || 0),
  };
}
