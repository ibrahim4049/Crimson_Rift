import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { ALL_PRODUCTS, CATALOG_BY_ID, UPDATES, buildCommands } from '@/lib/catalog';
import { ensureTables, getSql } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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

function slugifyId(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24) || `item_${Date.now().toString(36)}`
  );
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

const DEFAULT_VOTE_SITES = [
  { name: 'Minecraft-MP', url: 'https://minecraft-mp.com/', reward: 'Daily Vote Reward' },
  { name: 'TopG', url: 'https://topg.org/minecraft-servers/', reward: 'Daily Vote Reward' },
  { name: 'Planet Minecraft', url: 'https://www.planetminecraft.com/servers/', reward: 'Daily Vote Reward' },
  { name: 'MinecraftServers.org', url: 'https://minecraftservers.org/', reward: 'Daily Vote Reward' }
];

async function seedDefaultCmsIfEmpty(sql) {
  const [updCount, itemCount, voteCount] = await Promise.all([
    sql`SELECT COUNT(*)::int AS cnt FROM updates`,
    sql`SELECT COUNT(*)::int AS cnt FROM store_items`,
    sql`SELECT COUNT(*)::int AS cnt FROM vote_sites`
  ]);

  if ((updCount[0]?.cnt || 0) === 0) {
    for (const u of [...UPDATES].reverse()) {
      await sql`
        INSERT INTO updates (version, tag, color, title, date_label, summary, highlights_json)
        VALUES (${u.version}, ${u.tag || 'Update'}, ${u.color || '#FF1E42'}, ${u.title}, ${u.date || 'Dec 2026'}, ${u.summary}, ${JSON.stringify(u.highlights || [])})
      `;
    }
  }

  if ((itemCount[0]?.cnt || 0) === 0) {
    for (const p of ALL_PRODUCTS) {
      const cat = String(p.cat || 'extra').toLowerCase().includes('rank') ? 'rank' : 'crate';
      const desc = Array.isArray(p.perks) ? p.perks.slice(0, 2).join(' • ') : '';
      await sql`
        INSERT INTO store_items (id, name, category, price_bdt, price_usd, badge, description)
        VALUES (${p.id}, ${p.name}, ${cat}, ${Math.round(Number(p.priceBdt || 0))}, ${Number(p.priceUsd || 0)}, ${p.badge || null}, ${desc || null})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  if ((voteCount[0]?.cnt || 0) === 0) {
    for (const v of DEFAULT_VOTE_SITES) {
      await sql`
        INSERT INTO vote_sites (name, url, reward)
        VALUES (${v.name}, ${v.url}, ${v.reward})
      `;
    }
  }
}

// GET /api/admin -> returns live orders, tickets, claims, users, updates, storeItems, voteSites + stats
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
    await seedDefaultCmsIfEmpty(sql);
    const todayKey = getDhakaDateKey();

    const [ordersRaw, tickets, claims, users, updates, storeItems, voteSites] = await Promise.all([
      sql`SELECT id, mc_username, payment_method, sender_number, trx_id, currency, total_bdt, total_usd, items_json, status, created_at FROM orders ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id, mc_username, contact, category, order_id, subject, message, status, created_at FROM tickets ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id, date_key, mc_username, code_used, reward_label, reward_rarity, created_at FROM redeem_claims ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id, email, mc_username, created_at FROM users ORDER BY created_at DESC LIMIT 200`,
      sql`SELECT id, version, tag, color, title, date_label, summary, highlights_json, created_at FROM updates ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, category, price_bdt, price_usd, badge, description, created_at FROM store_items ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT id, name, url, reward, created_at FROM vote_sites ORDER BY id ASC LIMIT 30`
    ]);

    const settingsRows = await sql`SELECT key, value FROM site_settings`;
    const settingsMap = new Map(settingsRows.map((r) => [r.key, r.value]));
    const settings = {
      winterParticles: settingsMap.has('winter_particles') ? settingsMap.get('winter_particles') === 'true' : true
    };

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
      claimsToday: claims.filter((c) => c.date_key === todayKey).length,
      totalUsers: users.length
    };

    return NextResponse.json(
      { ok: true, authenticated: true, stats, orders, tickets, claims, users, updates, storeItems, voteSites, settings },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Admin GET error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to load dashboard data.' }, { status: 500 });
  }
}

// POST /api/admin -> Login OR generate code OR add CMS content (update, store_item, vote_site)
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '');

    // Protected admin actions
    if (['new_code', 'add_update', 'add_store_item', 'add_vote_site'].includes(action)) {
      if (!verifySession(request)) {
        return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
      }

      if (action === 'new_code') {
        return NextResponse.json({ ok: true, ...generateDailyCode() }, { headers: { 'Cache-Control': 'no-store' } });
      }

      const sql = getSql();
      if (!sql) return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 500 });
      await ensureTables(sql);

      if (action === 'add_update') {
        const version = String(body.version || 'v1.5').trim().slice(0, 20);
        const tag = String(body.tag || 'Update').trim().slice(0, 24);
        const color = String(body.color || '#FF1E42').trim().slice(0, 16);
        const title = String(body.title || '').trim().slice(0, 120);
        const dateLabel = String(body.dateLabel || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })).trim().slice(0, 40);
        const summary = String(body.summary || '').trim().slice(0, 500);
        const highlights = String(body.highlights || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 8);

        if (!title || !summary) {
          return NextResponse.json({ ok: false, error: 'Title and summary are required.' }, { status: 400 });
        }

        const inserted = await sql`
          INSERT INTO updates (version, tag, color, title, date_label, summary, highlights_json)
          VALUES (${version}, ${tag}, ${color}, ${title}, ${dateLabel}, ${summary}, ${JSON.stringify(highlights)})
          RETURNING id, version, tag, color, title, date_label, summary, highlights_json, created_at
        `;
        return NextResponse.json({ ok: true, update: inserted[0] });
      }

      if (action === 'add_store_item') {
        const name = String(body.name || '').trim().slice(0, 60);
        const category = String(body.category || 'extra').trim().slice(0, 24);
        const priceBdt = Math.max(0, Math.round(Number(body.priceBdt || 0)));
        const priceUsd = Math.max(0, Math.round(Number(body.priceUsd || 0) * 100) / 100);
        const badge = String(body.badge || '').trim().slice(0, 24);
        const description = String(body.description || '').trim().slice(0, 240);

        if (!name || priceBdt <= 0) {
          return NextResponse.json({ ok: false, error: 'Item name and BDT price are required.' }, { status: 400 });
        }

        const id = `${slugifyId(name)}_${Math.random().toString(36).slice(2, 5)}`;
        const inserted = await sql`
          INSERT INTO store_items (id, name, category, price_bdt, price_usd, badge, description)
          VALUES (${id}, ${name}, ${category}, ${priceBdt}, ${priceUsd}, ${badge || null}, ${description || null})
          RETURNING id, name, category, price_bdt, price_usd, badge, description, created_at
        `;
        return NextResponse.json({ ok: true, item: inserted[0] });
      }

      if (action === 'add_vote_site') {
        const name = String(body.name || '').trim().slice(0, 60);
        const url = String(body.url || '').trim().slice(0, 300);
        const reward = String(body.reward || '1× Lucky Crate Key').trim().slice(0, 80);

        if (!name || !/^https?:\/\//i.test(url)) {
          return NextResponse.json({ ok: false, error: 'Valid name and https:// URL are required.' }, { status: 400 });
        }

        const inserted = await sql`
          INSERT INTO vote_sites (name, url, reward)
          VALUES (${name}, ${url}, ${reward})
          RETURNING id, name, url, reward, created_at
        `;
        return NextResponse.json({ ok: true, site: inserted[0] });
      }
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
    return NextResponse.json({ ok: false, error: 'Request failed.' }, { status: 500 });
  }
}

// PATCH /api/admin -> Update order or ticket status (+ Discord embed for orders)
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

    if (type === 'update') {
      const updId = Number(id);
      const version = String(body.version || 'v1.5').trim().slice(0, 20);
      const tag = String(body.tag || 'Update').trim().slice(0, 24);
      const color = String(body.color || '#FF1E42').trim().slice(0, 16);
      const title = String(body.title || '').trim().slice(0, 120);
      const summary = String(body.summary || '').trim().slice(0, 500);
      const highlights = String(body.highlights || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 8);
      if (!updId || !title || !summary) {
        return NextResponse.json({ ok: false, error: 'ID, title, and summary are required.' }, { status: 400 });
      }
      const rows = await sql`
        UPDATE updates
        SET version = ${version}, tag = ${tag}, color = ${color}, title = ${title}, summary = ${summary}, highlights_json = ${JSON.stringify(highlights)}
        WHERE id = ${updId}
        RETURNING id
      `;
      return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Update not found.' }, { status: 404 });
    }

    if (type === 'store_item') {
      const name = String(body.name || '').trim().slice(0, 60);
      const category = String(body.category || 'extra').trim().slice(0, 24);
      const priceBdt = Math.max(0, Math.round(Number(body.priceBdt || 0)));
      const priceUsd = Math.max(0, Math.round(Number(body.priceUsd || 0) * 100) / 100);
      const badge = String(body.badge || '').trim().slice(0, 24);
      const description = String(body.description || '').trim().slice(0, 240);
      if (!id || !name) {
        return NextResponse.json({ ok: false, error: 'Item ID and name are required.' }, { status: 400 });
      }
      const rows = await sql`
        UPDATE store_items
        SET name = ${name}, category = ${category}, price_bdt = ${priceBdt}, price_usd = ${priceUsd}, badge = ${badge || null}, description = ${description || null}
        WHERE id = ${id}
        RETURNING id
      `;
      return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Store item not found.' }, { status: 404 });
    }

    if (type === 'vote_site') {
      const vId = Number(id);
      const name = String(body.name || '').trim().slice(0, 60);
      const url = String(body.url || '').trim().slice(0, 300);
      const reward = String(body.reward || '1× Lucky Crate Key').trim().slice(0, 80);
      if (!vId || !name || !/^https?:\/\//i.test(url)) {
        return NextResponse.json({ ok: false, error: 'Valid ID, name, and https:// URL are required.' }, { status: 400 });
      }
      const rows = await sql`
        UPDATE vote_sites
        SET name = ${name}, url = ${url}, reward = ${reward}
        WHERE id = ${vId}
        RETURNING id
      `;
      return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Vote link not found.' }, { status: 404 });
    }

    if (type === 'settings') {
      const key = String(body.key || '').trim();
      if (key !== 'winter_particles') {
        return NextResponse.json({ ok: false, error: 'Unsupported setting key.' }, { status: 400 });
      }
      const value = body.value === true || body.value === 'true' ? 'true' : 'false';
      await sql`
        INSERT INTO site_settings (key, value, updated_at)
        VALUES (${key}, ${value}, NOW())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
      `;
      return NextResponse.json({ ok: true, key, value: value === 'true' });
    }

    return NextResponse.json({ ok: false, error: 'Unknown type.' }, { status: 400 });
  } catch (err) {
    console.error('Admin PATCH error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update status.' }, { status: 500 });
  }
}

// DELETE /api/admin -> Delete record (order/ticket/user/update/store_item/vote_site) OR Logout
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
        const d = await sql`DELETE FROM orders WHERE id = ${id} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
      }
      if (type === 'ticket') {
        const d = await sql`DELETE FROM tickets WHERE id = ${id} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Ticket not found.' }, { status: 404 });
      }
      if (type === 'user') {
        const d = await sql`DELETE FROM users WHERE id = ${Number(id)} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'User not found.' }, { status: 404 });
      }
      if (type === 'update') {
        const d = await sql`DELETE FROM updates WHERE id = ${Number(id)} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Update not found.' }, { status: 404 });
      }
      if (type === 'store_item') {
        const d = await sql`DELETE FROM store_items WHERE id = ${id} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Store item not found.' }, { status: 404 });
      }
      if (type === 'vote_site') {
        const d = await sql`DELETE FROM vote_sites WHERE id = ${Number(id)} RETURNING id`;
        return d.length ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'Vote site not found.' }, { status: 404 });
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
