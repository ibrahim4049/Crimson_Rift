import { NextResponse } from 'next/server';
import { cleanMultiline, cleanText, generateId, sendDiscordEmbed } from '@/lib/catalog';
import { ensureTables, getSql } from '@/lib/db';

const VALID_CATEGORIES = new Set([
  'Payment & Order',
  'Rank / Keys Missing',
  'Bug Report',
  'Player Report',
  'General Help'
]);

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body.website) {
      return NextResponse.json({ ok: true, ticketId: 'TKT-IGNORED', status: 'open' });
    }

    const username = cleanText(body.username, 32);
    const contact = cleanText(body.contact, 100);
    const rawCategory = cleanText(body.category, 40);
    const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'General Help';
    const orderId = cleanText(body.orderId, 30);
    const subject = cleanText(body.subject, 120);
    const message = cleanMultiline(body.message, 1500);

    if (username.length < 3) {
      return NextResponse.json({ ok: false, error: 'Enter your Minecraft username.' }, { status: 400 });
    }
    if (contact.length < 3) {
      return NextResponse.json({ ok: false, error: 'Enter a Discord tag or email for replies.' }, { status: 400 });
    }
    if (subject.length < 3 || message.length < 10) {
      return NextResponse.json({ ok: false, error: 'Include a short subject and message (10+ chars).' }, { status: 400 });
    }

    const ticketId = generateId('TKT');

    const sql = getSql();
    if (sql) {
      await ensureTables(sql);
      await sql`
        INSERT INTO tickets (id, mc_username, contact, category, order_id, subject, message, status)
        VALUES (${ticketId}, ${username}, ${contact}, ${category}, ${orderId || null}, ${subject}, ${message}, 'open')
      `;
    }

    const embed = {
      title: `🎫 New Support Ticket — ${ticketId}`,
      color: 0xff6b35,
      fields: [
        { name: 'Player', value: `\`${username}\``, inline: true },
        { name: 'Contact', value: contact, inline: true },
        { name: 'Category', value: category, inline: true },
        ...(orderId ? [{ name: 'Related Order ID', value: `\`${orderId}\``, inline: true }] : []),
        { name: 'Subject', value: subject, inline: false },
        { name: 'Message', value: message, inline: false }
      ],
      footer: { text: sql ? 'Crimson Rift • Saved to Neon DB' : 'Crimson Rift Support Portal' },
      timestamp: new Date().toISOString()
    };

    const webhookUrl = process.env.DISCORD_TICKET_WEBHOOK_URL || process.env.DISCORD_ORDER_WEBHOOK_URL;
    const webhookSent = await sendDiscordEmbed(webhookUrl, embed);

    return NextResponse.json({
      ok: true,
      ticketId,
      status: 'open',
      savedToDb: Boolean(sql),
      webhookSent
    });
  } catch (err) {
    console.error('Ticket API error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create ticket. Please try again.' }, { status: 500 });
  }
}
