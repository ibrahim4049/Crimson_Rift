import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { CATALOG_BY_ID, buildCommands } from '@/lib/catalog';
import { ensureTables, getSql } from '@/lib/db';

const COOKIE_NAME = 'cr_admin_session';
const SESSION_DAYS = 7;

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || process.env.REDEEM_SECRET || '';
}

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.REDEEM_SECRET || 'cr-admin-fallback';
}

function getDhakaDateKey() {
  const now = new Date();
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function makeSessionToken() {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(exp);
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifySession(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value || '';
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(expStr).digest('hex');
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

function safePasswordMatch(input, expected) {
  if (!input || !expected) return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function generateDailyCode() {
  const dateKey = getDhakaDateKey();
  const custom = process.env.DAILY_REDEEM_CODE;
  if (custom && custom.trim()) {
    const code = custom.trim().toUpperCase();
    const url = `https://crimson-rift.vercel.app/redeem?code=${encodeURIComponent(code)}`;
    return { date: dateKey, code, shareLink: url, announcement: `🎁 **REDEEM CODE (${dateKey})**\nUse code **${code}** to claim a random reward!\nRedeem now: ${url}` };
  }
  const secret = process.env.REDEEM_SECRET || process.env.DISCORD_ORDER_WEBHOOK_URL || 'crimson-rift-daily-secret';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let nonce = '';
  for (let i = 0; i < 4; i++) nonce += chars[bytes[i] % chars.length];
  const sig = crypto.createHmac('sha256', secret).update(`${dateKey}:${nonce}`).digest('hex').slice(0, 4).toUpperCase();
  const code = `RIFT-${nonce}-${sig}`;
  const url = `https://crimson-rift.vercel.app/redeem?code=${encodeURIComponent(code)}`;
  return { date: dateKey, code, shareLink: url, announcement: `🎁 **REDEEM CODE (${dateKey})**\nUse code **${code}** to claim a random reward!\nRedeem now: ${url}` };
}

function computeOrderCommands(username, itemsJson) {
  try {
    const items = JSON.parse(itemsJson || '[]');
    const enriched = items
      .map((i) => {
        const prod = CATALOG_BY_ID[i.id];
        return prod ? { ...prod, qty: Number(i.qty) || 1 } : null;
      })
      .filter(Boolean);
    return buildCommands(username, enriched);
  } catch {
    return [];
  }
}

// GET /api/admin -> returns live orders, tickets, redeem_claims + stats (requires valid cookie)
export async function GET(request) {
  if (!verifySession(request)) {
    return NextResponse.json({ ok: false, authenticated: false }, { status: 401 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, error: 'Database URL not configured' }, { status: 500 });
  }

  try {
    await ensureTables(sql);
    const todayKey = getDhakaDateKey();

    const [ordersRaw, tickets, claims] = await Promise.all([
      sql`SELECT id, mc_username, payment_method, sender_number, trx_id, currency, total_bdt, total_usd, items_json, status, created_at FROM orders ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id, mc_username, contact, category, order_id, subject, message, status, created_at FROM tickets ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id, date_key, mc_username, code_used, reward_label, reward_rarity, created_at FROM redeem_claims ORDER BY created_at DESC LIMIT 100`
    ]);

    const orders = ordersRaw.map((o) => ({
      ...o,
      commands: computeOrderCommands(o.mc_username, o.items_json)
    }));

    const stats = {
      revenueBdt: orders
        .filter((o) => o.status === 'verified' || o.status === 'delivered')
        .reduce((sum, o) => sum + Number(o.total_bdt || 0), 0),
      pendingOrders: orders.filter((o) => o.status === 'pending_review').length,
      openTickets: tickets.filter((t) => t.status === 'open').length,
      claimsToday: claims.filter((c) => c.date_key === todayKey).length
    };

    return NextResponse.json(
      { ok: true, authenticated: true, stats, orders, tickets, claims },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Admin GET error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to load dashboard data.' }, { status: 500 });
  }
}

// POST /api/admin -> Login OR generate fresh daily redeem code
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));

    // Generate a fresh random redeem code (requires active admin session)
    if (body.action === 'new_code') {
      if (!verifySession(request)) {
        return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.json({ ok: true, ...generateDailyCode() }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // Login check
    const expectedPassword = getAdminPassword();
    if (!expectedPassword) {
      return NextResponse.json(
        { ok: false, error: 'ADMIN_PASSWORD (or REDEEM_SECRET) is not set in Vercel env vars.' },
        { status: 500 }
      );
    }

    if (!safePasswordMatch(String(body.password || ''), expectedPassword)) {
      return NextResponse.json({ ok: false, error: 'Wrong admin password.' }, { status: 401 });
    }

    const token = makeSessionToken();
    const res = NextResponse.json({ ok: true, authenticated: true });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_DAYS * 24 * 60 * 60
    });
    return res;
  } catch (err) {
    console.error('Admin POST error:', err);
    return NextResponse.json({ ok: false, error: 'Login failed.' }, { status: 500 });
  }
}

// PATCH /api/admin -> Update order or ticket status in Neon Postgres
export async function PATCH(request) {
  if (!verifySession(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 500 });

  try {
    await ensureTables(sql);
    const body = await request.json().catch(() => ({}));
    const type = body.type;
    const id = String(body.id || '').trim();
    const status = String(body.status || '').trim();

    if (type === 'order') {
      const allowed = new Set(['pending_review', 'verified', 'delivered', 'rejected']);
      if (!allowed.has(status) || !id) {
        return NextResponse.json({ ok: false, error: 'Invalid order update.' }, { status: 400 });
      }
      await sql`UPDATE orders SET status = ${status} WHERE id = ${id}`;
      return NextResponse.json({ ok: true });
    }

    if (type === 'ticket') {
      const allowed = new Set(['open', 'replied', 'closed']);
      if (!allowed.has(status) || !id) {
        return NextResponse.json({ ok: false, error: 'Invalid ticket update.' }, { status: 400 });
      }
      await sql`UPDATE tickets SET status = ${status} WHERE id = ${id}`;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'Unknown type.' }, { status: 400 });
  } catch (err) {
    console.error('Admin PATCH error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update status.' }, { status: 500 });
  }
}

// DELETE /api/admin -> Logout
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
