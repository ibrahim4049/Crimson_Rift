import { neon } from '@neondatabase/serverless';

let tablesReady = false;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  return neon(url);
}

export async function ensureTables(sql) {
  if (!sql || tablesReady) return;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      mc_username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      mc_username TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      sender_number TEXT,
      trx_id TEXT,
      currency TEXT NOT NULL DEFAULT 'BDT',
      total_bdt INTEGER NOT NULL DEFAULT 0,
      total_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
      items_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending_review',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      mc_username TEXT NOT NULL,
      contact TEXT NOT NULL,
      category TEXT NOT NULL,
      order_id TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS redeem_claims (
      id SERIAL PRIMARY KEY,
      date_key TEXT NOT NULL,
      mc_username TEXT NOT NULL,
      code_used TEXT NOT NULL,
      reward_label TEXT NOT NULL,
      reward_rarity TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (date_key, mc_username)
    )
  `;

  tablesReady = true;
}
