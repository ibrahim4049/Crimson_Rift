// Drop-in Next.js App Router API route for Crimson Rift Admin Dashboard ↔ CrimsonMOTD sync
// Place at: src/app/api/motd/route.js

let fallbackMotd = {
  line1: "&#FF1E42&l✦ ᴄʀɪᴍꜱᴏɴ ʀɪꜰᴛ &8» &#FF6B35ꜱᴜʀᴠɪᴠᴀʟ &8| &#FFB800ʟɪꜰᴇꜱᴛᴇᴀʟ &8| &#38D399ʙᴇᴅᴡᴀʀꜱ",
  line2: "&#A0A0B0Season 1 Live &8• &#38D399crimson-rift.vercel.app &8• &#FFB8001.21.11",
  maintenance: false,
  maxPlayers: 100,
  updatedAt: new Date().toISOString(),
};

async function getDb() {
  if (!process.env.DATABASE_URL) return null;
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(process.env.DATABASE_URL);
  await sql`
    CREATE TABLE IF NOT EXISTS server_motd (
      id INTEGER PRIMARY KEY,
      line1 TEXT NOT NULL,
      line2 TEXT NOT NULL,
      maintenance BOOLEAN NOT NULL DEFAULT FALSE,
      max_players INTEGER NOT NULL DEFAULT 100,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  return sql;
}

export async function GET() {
  try {
    const sql = await getDb();
    if (sql) {
      const rows = await sql`SELECT line1, line2, maintenance, max_players, updated_at FROM server_motd WHERE id = 1`;
      if (rows.length > 0) {
        const r = rows[0];
        return Response.json({
          line1: r.line1,
          line2: r.line2,
          maintenance: Boolean(r.maintenance),
          maxPlayers: Number(r.max_players),
          updatedAt: r.updated_at,
        });
      }
    }
  } catch (err) {
    console.error("GET /api/motd DB fallback:", err);
  }
  return Response.json(fallbackMotd);
}

export async function POST(request) {
  const secret = process.env.QUEUE_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization") || "";
    if (auth !== `Bearer ${secret}`) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const next = {
    line1: String(body.line1 ?? fallbackMotd.line1).slice(0, 200),
    line2: String(body.line2 ?? fallbackMotd.line2).slice(0, 200),
    maintenance: Boolean(body.maintenance),
    maxPlayers: Math.max(1, Math.min(10000, Number(body.maxPlayers) || 100)),
    updatedAt: new Date().toISOString(),
  };

  fallbackMotd = next;

  try {
    const sql = await getDb();
    if (sql) {
      await sql`
        INSERT INTO server_motd (id, line1, line2, maintenance, max_players, updated_at)
        VALUES (1, ${next.line1}, ${next.line2}, ${next.maintenance}, ${next.maxPlayers}, NOW())
        ON CONFLICT (id) DO UPDATE SET
          line1 = EXCLUDED.line1,
          line2 = EXCLUDED.line2,
          maintenance = EXCLUDED.maintenance,
          max_players = EXCLUDED.max_players,
          updated_at = NOW()
      `;
    }
  } catch (err) {
    console.error("POST /api/motd DB error:", err);
  }

  return Response.json({ ok: true, ...next });
}
