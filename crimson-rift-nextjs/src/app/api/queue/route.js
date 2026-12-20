import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS reward_queue (
      id SERIAL PRIMARY KEY,
      player_name VARCHAR(64) NOT NULL,
      command TEXT NOT NULL,
      source VARCHAR(32) DEFAULT 'website',
      delivered BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      delivered_at TIMESTAMPTZ
    )
  `;
}

function isAuthorized(req) {
  const secret = process.env.QUEUE_SECRET;
  if (!secret) return false;
  const auth = req.headers.get("authorization") || "";
  return auth === `Bearer ${secret}`;
}

// Called by CrimsonCore RedeemPoller every 30s
export async function GET(req) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTable();

  // Atomically fetch & mark pending rewards delivered so they never duplicate
  const items = await sql`
    WITH next_batch AS (
      SELECT id FROM reward_queue
      WHERE delivered = FALSE
      ORDER BY id ASC
      LIMIT 20
      FOR UPDATE SKIP LOCKED
    )
    UPDATE reward_queue rq
    SET delivered = TRUE, delivered_at = NOW()
    FROM next_batch
    WHERE rq.id = next_batch.id
    RETURNING rq.id, rq.player_name, rq.command
  `;

  return NextResponse.json({ ok: true, items });
}

// Called by your /api/redeem or /admin dashboard to queue a command
export async function POST(req) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.player_name || !body?.command) {
    return NextResponse.json(
      { error: "player_name and command are required" },
      { status: 400 }
    );
  }

  await ensureTable();

  const [row] = await sql`
    INSERT INTO reward_queue (player_name, command, source)
    VALUES (${String(body.player_name)}, ${String(body.command)}, ${String(body.source || "website")})
    RETURNING id, player_name, command, delivered
  `;

  return NextResponse.json({ ok: true, item: row }, { status: 201 });
}
