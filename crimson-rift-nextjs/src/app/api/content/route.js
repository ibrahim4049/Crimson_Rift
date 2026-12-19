import { NextResponse } from 'next/server';
import { ensureTables, getSql } from '@/lib/db';

export async function GET() {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json(
      { ok: true, updates: [], storeItems: [], voteSites: [] },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    await ensureTables(sql);
    const [updatesRaw, storeItemsRaw, voteSitesRaw] = await Promise.all([
      sql`SELECT id, version, tag, color, title, date_label, summary, highlights_json, created_at FROM updates ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, category, price_bdt, price_usd, badge, description, created_at FROM store_items ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, url, reward, created_at FROM vote_sites ORDER BY id ASC LIMIT 20`
    ]);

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

    return NextResponse.json(
      { ok: true, updates, storeItems, voteSites },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Content GET error:', err);
    return NextResponse.json(
      { ok: true, updates: [], storeItems: [], voteSites: [] },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
