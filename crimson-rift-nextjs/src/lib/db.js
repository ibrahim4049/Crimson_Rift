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
      avatar_skin TEXT,
      bio TEXT,
      discord_tag TEXT,
      banner_theme TEXT NOT NULL DEFAULT 'crimson',
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Safe migrations for existing users table
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_skin TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_tag TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS banner_theme TEXT NOT NULL DEFAULT 'crimson'`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`;

  await sql`
    CREATE TABLE IF NOT EXISTS email_verifications (
      email TEXT PRIMARY KEY,
      mc_username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,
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

  await sql`
    CREATE TABLE IF NOT EXISTS updates (
      id SERIAL PRIMARY KEY,
      version TEXT NOT NULL,
      tag TEXT NOT NULL DEFAULT 'Update',
      color TEXT NOT NULL DEFAULT '#FF1E42',
      title TEXT NOT NULL,
      date_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      highlights_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS store_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'extra',
      price_bdt INTEGER NOT NULL DEFAULT 0,
      price_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
      badge TEXT,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS vote_sites (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      reward TEXT NOT NULL DEFAULT '1× Lucky Crate Key',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  tablesReady = true;
}
