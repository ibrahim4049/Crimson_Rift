import { NextResponse } from 'next/server';
import { DEFAULT_SERVER_IP } from '@/lib/catalog';

export async function GET() {
  const serverIp = process.env.SERVER_IP || DEFAULT_SERVER_IP;
  try {
    const resp = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(serverIp)}`, {
      headers: { 'User-Agent': 'CrimsonRiftNextPortal/1.0' },
      next: { revalidate: 60 }
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    return NextResponse.json(
      {
        ok: true,
        serverIp,
        online: Boolean(data.online),
        players: data.players?.online ?? 0,
        maxPlayers: data.players?.max ?? 0,
        version: data.version || '1.21.11'
      },
      { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=120' } }
    );
  } catch {
    return NextResponse.json({
      ok: false,
      serverIp,
      online: false,
      players: 0,
      maxPlayers: 0,
      version: '1.21.11'
    });
  }
}
