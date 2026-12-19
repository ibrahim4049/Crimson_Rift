import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  CATALOG_BY_ID,
  MOBILE_METHODS,
  VALID_PAYMENTS,
  buildCommands,
  cleanText,
  isValidMcUsername,
  isValidPhone,
  sendDiscordEmbed
} from '@/lib/catalog';
import { ensureTables, getSql } from '@/lib/db';

function generateOrderCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += chars[bytes[i] % chars.length];
  return `RIFT-${suffix}`;
}

const USER_COOKIE_NAME = 'cr_user_session';

function getUserSessionSecret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.REDEEM_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'crimson-rift-player-session-fallback'
  );
}

function readUserSession(request) {
  const token = request.cookies.get(USER_COOKIE_NAME)?.value || '';
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = crypto.createHmac('sha256', getUserSessionSecret()).update(payloadB64).digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!data?.id || !data?.mc_username || !data?.exp || Date.now() > Number(data.exp)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function POST(request) {
  try {
    const session = readUserSession(request);
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Please sign in at /login before placing an order.' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    if (body.website) {
      return NextResponse.json({ ok: true, orderId: 'RIFT-0000', status: 'pending_review' });
    }

    const username = cleanText(session.mc_username || body.username, 16);
    const paymentMethod = cleanText(body.paymentMethod, 20).toLowerCase();
    const senderNumber = cleanText(body.senderNumber, 20);
    const trxId = cleanText(body.trxId, 40).toUpperCase();
    const currency = body.currency === 'USD' ? 'USD' : 'BDT';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!isValidMcUsername(username)) {
      return NextResponse.json({ ok: false, error: 'Enter a valid Minecraft username (3-16 chars).' }, { status: 400 });
    }
    if (!VALID_PAYMENTS.has(paymentMethod)) {
      return NextResponse.json({ ok: false, error: 'Invalid payment method.' }, { status: 400 });
    }
    if (MOBILE_METHODS.has(paymentMethod)) {
      if (!isValidPhone(senderNumber)) {
        return NextResponse.json({ ok: false, error: 'Enter a valid 11-digit mobile number.' }, { status: 400 });
      }
      if (trxId.length < 6) {
        return NextResponse.json({ ok: false, error: 'Enter a valid Transaction ID (TrxID).' }, { status: 400 });
      }
    }
    if (rawItems.length === 0 || rawItems.length > 20) {
      return NextResponse.json({ ok: false, error: 'Cart must contain 1 to 20 items.' }, { status: 400 });
    }

    const sql = getSql();
    if (sql) {
      await ensureTables(sql);
    }

    const lineItems = [];
    let totalBdt = 0;
    let totalUsd = 0;
    for (const entry of rawItems) {
      const itemId = cleanText(entry?.id, 60);
      const qty = Math.floor(Number(entry?.qty));
      if (!itemId || !Number.isFinite(qty) || qty < 1 || qty > 25) {
        return NextResponse.json({ ok: false, error: 'Invalid item or quantity in cart.' }, { status: 400 });
      }

      let product = CATALOG_BY_ID[itemId] || null;
      if (!product && sql) {
        const rows = await sql`
          SELECT id, name, category, price_bdt, price_usd
          FROM store_items
          WHERE id = ${itemId}
          LIMIT 1
        `;
        if (rows.length > 0) {
          product = {
            id: rows[0].id,
            name: rows[0].name,
            cat: rows[0].category || 'Custom',
            priceBdt: Number(rows[0].price_bdt || 0),
            priceUsd: Number(rows[0].price_usd || 0),
            isCustom: true
          };
        }
      }

      if (!product) {
        return NextResponse.json({ ok: false, error: `Unknown store item in cart: ${itemId}` }, { status: 400 });
      }

      lineItems.push({ ...product, qty });
      totalBdt += product.priceBdt * qty;
      totalUsd += product.priceUsd * qty;
    }

    totalUsd = Math.round(totalUsd * 100) / 100;
    let orderId = generateOrderCode();

    if (sql) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const existing = await sql`SELECT id FROM orders WHERE id = ${orderId} LIMIT 1`;
        if (existing.length === 0) break;
        orderId = generateOrderCode();
      }
      await sql`
        INSERT INTO orders (id, mc_username, payment_method, sender_number, trx_id, currency, total_bdt, total_usd, items_json, status)
        VALUES (
          ${orderId},
          ${username},
          ${paymentMethod},
          ${MOBILE_METHODS.has(paymentMethod) ? senderNumber : null},
          ${MOBILE_METHODS.has(paymentMethod) ? trxId : null},
          ${currency},
          ${totalBdt},
          ${totalUsd},
          ${JSON.stringify(lineItems.map((i) => ({ id: i.id, name: i.name, qty: i.qty })))},
          'pending_review'
        )
      `;
    }

    const baseCommands = buildCommands(username, lineItems);
    const customNotes = lineItems
      .filter((i) => i.isCustom)
      .map((i) => `# Custom delivery: ${i.qty}x ${i.name} for ${username}`);
    const commands = [...baseCommands, ...customNotes];
    const itemsText = lineItems.map((i) => `• ${i.qty}× ${i.name}`).join('\n');
    const priceLabel = currency === 'BDT' ? `৳${totalBdt} ($${totalUsd.toFixed(2)})` : `$${totalUsd.toFixed(2)} (৳${totalBdt})`;

    const embed = {
      title: `🛒 New Store Order — ${orderId}`,
      color: 0xe11d48,
      fields: [
        { name: 'Player Username', value: `\`${username}\``, inline: true },
        { name: 'Payment Method', value: paymentMethod.toUpperCase(), inline: true },
        { name: 'Total Amount', value: priceLabel, inline: true },
        { name: 'Items Ordered', value: itemsText, inline: false },
        ...(MOBILE_METHODS.has(paymentMethod)
          ? [
              { name: 'Sender Number', value: `\`${senderNumber}\``, inline: true },
              { name: 'TrxID', value: `\`${trxId}\``, inline: true }
            ]
          : []),
        {
          name: 'Ready-to-Run Console Commands',
          value: commands.length > 0 ? `\`\`\`\n${commands.join('\n')}\n\`\`\`` : 'Manual delivery required.',
          inline: false
        }
      ],
      footer: { text: sql ? 'Crimson Rift • Saved to Neon DB' : 'Crimson Rift Store' },
      timestamp: new Date().toISOString()
    };

    const webhookSent = await sendDiscordEmbed(process.env.DISCORD_ORDER_WEBHOOK_URL, embed);

    return NextResponse.json({
      ok: true,
      orderId,
      totalBdt,
      totalUsd,
      currency,
      status: 'pending_review',
      savedToDb: Boolean(sql),
      webhookSent
    });
  } catch (err) {
    console.error('Order API error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to submit order. Please try again.' }, { status: 500 });
  }
}
