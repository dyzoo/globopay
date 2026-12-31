/* eslint-disable @typescript-eslint/no-explicit-any */
import { Pool } from "pg";
import crypto from "node:crypto";

let _pool: Pool | null = null;
let _init: Promise<void> | null = null;

function getPool(): Pool {
  if (_pool) return _pool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  _pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
  return _pool;
}

export type Db = {
  exec: (sql: string) => Promise<void>;
  prepare: (sql: string) => {
    run: (...params: unknown[]) => Promise<{ changes: number }>;
    get: (...params: unknown[]) => Promise<any>;
    all: (...params: unknown[]) => Promise<any[]>;
  };
};

function convertPlaceholders(sql: string): string {
  let i = 0;
  let out = "";
  let inSingle = false;
  for (let idx = 0; idx < sql.length; idx++) {
    const ch = sql[idx];
    if (ch === "'" ) { inSingle = !inSingle; out += ch; continue; }
    if (ch === "?" && !inSingle) { i++; out += "$" + i; continue; }
    out += ch;
  }
  return out;
}

function makeDb(pool: Pool): Db {
  return {
    async exec(sql: string) { await pool.query(sql); },
    prepare(sql: string) {
      const pgSql = convertPlaceholders(sql);
      return {
        async run(...params: unknown[]) {
          const res = await pool.query(pgSql, params);
          return { changes: res.rowCount ?? 0 };
        },
        async get(...params: unknown[]) {
          const res = await pool.query(pgSql, params);
          return res.rows[0];
        },
        async all(...params: unknown[]) {
          const res = await pool.query(pgSql, params);
          return res.rows;
        },
      };
    },
  };
}

async function migrate(db: Db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'merchant',
      status TEXT NOT NULL DEFAULT 'pending',
      business_name TEXT,
      business_type TEXT,
      tin TEXT,
      brela TEXT,
      nida TEXT,
      business_address TEXT,
      payout_phone TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      key_prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      key_plain TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      revoked_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'mobile_money',
      reference TEXT NOT NULL UNIQUE,
      merchant_reference TEXT,
      amount INTEGER NOT NULL,
      fee INTEGER NOT NULL DEFAULT 0,
      net_amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TZS',
      phone TEXT,
      customer_name TEXT,
      customer_email TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      provider_reference TEXT,
      checkout_url TEXT,
      note TEXT,
      raw_response TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS payment_links (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      amount INTEGER,
      currency TEXT NOT NULL DEFAULT 'TZS',
      slug TEXT NOT NULL UNIQUE,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS otps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      purpose TEXT NOT NULL,
      payload TEXT,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS webhook_events (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      reference TEXT,
      merchant_reference TEXT,
      status TEXT,
      signature_valid INTEGER NOT NULL DEFAULT 0,
      payload TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_tx_ref ON transactions(reference);
    CREATE INDEX IF NOT EXISTS idx_keys_user ON api_keys(user_id);
    CREATE INDEX IF NOT EXISTS idx_links_slug ON payment_links(slug);
    CREATE INDEX IF NOT EXISTS idx_otps_user ON otps(user_id);
    CREATE INDEX IF NOT EXISTS idx_webhook_ref ON webhook_events(reference);
  `);

  await db.exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_phone TEXT;`);
  await db.exec(`ALTER TABLE transactions ADD COLUMN IF NOT EXISTS meta TEXT;`);
  await db.exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS webhook_url TEXT;`);
  await db.exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS webhook_secret TEXT;`);

  const defaults: Record<string,string> = {
    collection_fee_percent: "2",
    collection_fee_flat: "0",
    payout_fee_percent: "2",
    payout_fee_flat: "0",
  };
  for (const [k,v] of Object.entries(defaults)) {
    await db.prepare(`INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT (key) DO NOTHING`).run(k,v);
  }

  const row = (await db.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").get()) as {id:string}|undefined;
  if (!row) {
    const id = crypto.randomUUID();
    const hash = hashPassword(process.env.ADMIN_INITIAL_PASSWORD || "Admin@12345");
    await db.prepare(
      `INSERT INTO users (id,name,email,phone,password_hash,role,status,business_name) VALUES (?,?,?,?,?,?,?,?)`
    ).run(id, "GloboPay Admin", "admin@globopay.co.tz", "255700000000", hash, "admin", "approved", "GloboPay");
  }
}

export async function getDb(): Promise<Db> {
  const pool = getPool();
  const db = makeDb(pool);
  if (!_init) {
    _init = migrate(db).catch((e) => { _init = null; throw e; });
  }
  await _init;
  return db;
}

export async function getSetting(key: string, fallback: string): Promise<string> {
  const db = await getDb();
  const row = (await db.prepare("SELECT value FROM settings WHERE key=?").get(key)) as {value:string}|undefined;
  return row?.value ?? fallback;
}
export async function setSetting(key: string, value: string) {
  const db = await getDb();
  await db.prepare(`INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value=excluded.value`).run(key, value);
}
export async function getSettings() {
  const db = await getDb();
  const rows = (await db.prepare("SELECT key,value FROM settings").all()) as {key:string;value:string}[];
  const out: Record<string,string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  try { return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derived, "hex")); } catch { return false; }
}
export function uid() { return crypto.randomUUID(); }
export function nowIso() { return new Date().toISOString(); }

export default getDb;
