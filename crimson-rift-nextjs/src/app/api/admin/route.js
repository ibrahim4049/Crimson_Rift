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

function formatOrderItemsSummary(itemsJson) {
  try {
    const items = JSON.parse(itemsJson || '[]');
    if (!Array.isArray(items) || items.length === 0) return '—';
    return items
      .map((i) => {
        const prod = CATALOG_BY_ID[i.id];
        const name = prod?.name || i.id;
        return `${Number(i.qty) || 1}× ${name}`;
      })
      .join(', ');
  } catch {
    return '—';
  }
}

async function sendOrderStatusDiscord(order) {
  const webhookUrl = process.env.DISCORD_COMPLETED_WEBHOOK_URL || process.env.DISCORD_ORDER_WEBHOOK_URL;
  if (!webhookUrl) return false;

  const statusMeta = {
    verified: {
      title: 'Payment Verified',
      emoji: '🛡️',
      color: 0x38bdf8,
      description: 'Payment confirmed in Admin Panel. Ready for in-game delivery.'
    },
    delivered: {
      title: 'Order Completed & Delivered',
      emoji: '✅',
      color: 0x38d399,
      description: 'This order has been completed and marked as **Delivered**.'
    },
    rejected: {
      title: 'Order Rejected',
      emoji: '❌',
      color: 0xff1e42,
      description: 'This order was rejected in the Admin Panel.'
    }
  };

  const meta = statusMeta[order.status];
  if (!meta) return false;

  const amountText =
    order.currency === 'USD'
      ? `$${Number(order.total_usd || 0).toFixed(2)} USD`
      : `৳${Number(order.total_bdt || 0)} BDT`;

  const fields = [
    { name: 'Order ID', value: `\`${order.id}\``, inline: true },
    { name: 'Minecraft Player', value: `**${order.mc_username}**`, inline: true },
    { name: 'Amount', value: amountText, inline: true },
    { name: 'Method', value: String(order.payment_method || '—').toUpperCase(), inline: true },
    { name: 'TrxID', value: order.trx_id ? `\`${order.trx_id}\`` : '—', inline: true },
    { name: 'Items', value: formatOrderItemsSummary(order.items_json), inline: false }
  ];

  if (order.status === 'verified') {
    const cmds = computeOrderCommands(order.mc_username, order.items_json);
    if (cmds.length > 0) {
      fields.push({
        name: 'Console Commands',
        value: `\`\`\`\n${cmds.join('\n')}\n\`\`\``,
        inline: false
      });
    }
  }

  const embed = {
    title: `${meta.emoji} ${meta.title}`,
    description: meta.description,
    color: meta.color,
    thumbnail: {
      url: `https://mc-heads.net/avatar/${encodeURIComponent(order.mc_username)}/64`
    },
    fields,
    footer: { text: 'Crimson Rift Store • Admin Status Update' },
    timestamp: new Date().toISOString()
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [embed] })
    });
    return res.ok;
  } catch (err) {
    console.error('Discord status webhook error:', err);
    return false;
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

// PATCH /api/admin -> Update order or ticket status in Neon Postgres (+ Discord embed for orders)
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
      const updated = await sql`
        UPDATE orders
        SET status = ${status}
        WHERE id = ${id}
        RETURNING id, mc_username, payment_method, sender_number, trx_id, currency, total_bdt, total_usd, items_json, status
      `;
      if (updated.length === 0) {
        return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
      }

      let discordSent = false;
      if (status === 'verified' || status === 'delivered' || status === 'rejected') {
        discordSent = await sendOrderStatusDiscord(updated[0]);
      }

      return NextResponse.json({ ok: true, discordSent });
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

// DELETE /api/admin -> Delete an order/ticket (if ?type=&id=) OR Logout
export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const id = String(searchParams.get('id') || '').trim();

  if (type && id) {
    if (!verifySession(request)) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
    const sql = getSql();
    if (!sql) return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 500 });

    try {
      await ensureTables(sql);
      if (type === 'order') {
        const deleted = await sql`DELETE FROM orders WHERE id = ${id} RETURNING id`;
        if (deleted.length === 0) {
          return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
        }
        return NextResponse.json({ ok: true, deletedId: id });
      }
      if (type === 'ticket') {
        const deleted = await sql`DELETE FROM tickets WHERE id = ${id} RETURNING id`;
        if (deleted.length === 0) {
          return NextResponse.json({ ok: false, error: 'Ticket not found.' }, { status: 404 });
        }
        return NextResponse.json({ ok: true, deletedId: id });
      }
      return NextResponse.json({ ok: false, error: 'Unsupported delete type.' }, { status: 400 });
    } catch (err) {
      console.error('Admin DELETE error:', err);
      return NextResponse.json({ ok: false, error: 'Failed to delete item.' }, { status: 500 });
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
