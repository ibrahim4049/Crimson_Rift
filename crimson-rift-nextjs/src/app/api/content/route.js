import { NextResponse } from 'next/server';
import { ensureTables, getSql } from '@/lib/db';

// Critical for Next.js 14 App Router on Vercel: prevent static caching!
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

export async function GET() {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json(
      { ok: true, updates: [], storeItems: [], voteSites: [], recentBuyers: [], settings: { winterParticles: true } },
      { headers: NO_CACHE_HEADERS }
    );
  }

  try {
    await ensureTables(sql);
    const [updatesRaw, storeItemsRaw, voteSitesRaw, buyersRaw, settingsRaw] = await Promise.all([
      sql`SELECT id, version, tag, color, title, date_label, summary, highlights_json, created_at FROM updates ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, category, price_bdt, price_usd, badge, description, created_at FROM store_items ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, url, reward, created_at FROM vote_sites ORDER BY id ASC LIMIT 20`,
      sql`SELECT id, mc_username, items_json, status, created_at FROM orders WHERE status IN ('verified', 'delivered') ORDER BY created_at DESC LIMIT 5`,
      sql`SELECT key, value FROM site_settings`
    ]);

    const settingsMap = new Map(settingsRaw.map((r) => [r.key, r.value]));
    const winterParticles = settingsMap.has('winter_particles') ? settingsMap.get('winter_particles') === 'true' : true;

    const updates = updatesRaw.map((u) => {
      let highlights = [];
      try {
        const parsed = JSON.parse(u.highlights_json || '[]');
        if (Array.isArray(parsed)) highlights = parsed;
      } catch {
        highlights = [];
      }
      return {
        id: u.id,
        version: u.version,
        tag: u.tag,
        color: u.color || '#FF1E42',
        title: u.title,
        date: u.date_label,
        summary: u.summary,
        highlights
      };
    });

    const storeItems = storeItemsRaw.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      priceBdt: Number(s.price_bdt || 0),
      priceUsd: Number(s.price_usd || 0),
      badge: s.badge || '',
      description: s.description || ''
    }));

    const voteSites = voteSitesRaw.map((v) => ({
      id: `db_vote_${v.id}`,
      dbId: v.id,
      name: v.name,
      url: v.url,
      reward: v.reward
    }));

    const recentBuyers = buyersRaw.map((o) => {
      let itemLabel = 'Store Order';
      try {
        const items = JSON.parse(o.items_json || '[]');
        if (Array.isArray(items) && items.length > 0) {
          const first = items[0];
          const extra = items.length > 1 ? ` +${items.length - 1}` : '';
          itemLabel = `${first.qty > 1 ? `${first.qty}× ` : ''}${first.name || 'Item'}${extra}`;
        }
      } catch {}
      return {
        id: o.id,
        username: o.mc_username,
        item: itemLabel,
        status: o.status,
        createdAt: o.created_at
      };
    });

    return NextResponse.json(
      { ok: true, updates, storeItems, voteSites, recentBuyers, settings: { winterParticles } },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (err) {
    console.error('Content GET error:', err);
    return NextResponse.json(
      { ok: false, updates: [], storeItems: [], voteSites: [], recentBuyers: [], settings: { winterParticles: true } },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
