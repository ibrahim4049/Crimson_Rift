import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { cleanText, isValidMcUsername, sendDiscordEmbed } from '@/lib/catalog';
import { ensureTables, getSql } from '@/lib/db';

const REWARD_POOL = [
  { id: 'keys_1', weight: 45, rarity: 'Common', color: '#64748b', label: '1× Lucky Crate Key', cmd: (u) => `crazycrates give virtual Lucky 1 ${u}` },
  { id: 'cash_500', weight: 25, rarity: 'Common', color: '#10b981', label: '$500 In-Game Cash', cmd: (u) => `eco give ${u} 500` },
  { id: 'keys_2', weight: 15, rarity: 'Uncommon', color: '#0284c7', label: '2× Lucky Crate Keys', cmd: (u) => `crazycrates give virtual Lucky 2 ${u}` },
  { id: 'cash_1500', weight: 8, rarity: 'Uncommon', color: '#059669', label: '$1,500 In-Game Cash', cmd: (u) => `eco give ${u} 1500` },
  { id: 'keys_3', weight: 5, rarity: 'Rare', color: '#ff6b35', label: '3× Lucky Crate Keys', cmd: (u) => `crazycrates give virtual Lucky 3 ${u}` },
  { id: 'keys_5', weight: 2, rarity: 'Epic', color: '#e11d48', label: '5× Lucky Crate Keys', cmd: (u) => `crazycrates give virtual Lucky 5 ${u}` }
];

function getDhakaDateKey() {
  const now = new Date();
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function getSecret() {
  return process.env.REDEEM_SECRET || process.env.DISCORD_ORDER_WEBHOOK_URL || 'crimson-rift-daily-secret';
}

function signNonce(dateKey, nonce) {
  return crypto.createHmac('sha256', getSecret()).update(`${dateKey}:${nonce}`).digest('hex').slice(0, 4).toUpperCase();
}

function generateRandomSignedCode(dateKey) {
  const custom = process.env.DAILY_REDEEM_CODE;
  if (custom && custom.trim()) return custom.trim().toUpperCase();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let nonce = '';
  for (let i = 0; i < 4; i++) nonce += chars[bytes[i] % chars.length];
  return `RIFT-${nonce}-${signNonce(dateKey, nonce)}`;
}

function verifyCode(enteredCode, dateKey) {
  const custom = process.env.DAILY_REDEEM_CODE;
  if (custom && custom.trim() && enteredCode === custom.trim().toUpperCase()) return true;
  const match = enteredCode.match(/^RIFT-([A-Z2-9]{4})-([A-F0-9]{4})$/);
  if (!match) return false;
  const [, nonce, sig] = match;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(signNonce(dateKey, nonce)));
}

function rollReward() {
  const total = REWARD_POOL.reduce((sum, r) => sum + r.weight, 0);
  let r = Math.random() * total;
  for (const item of REWARD_POOL) {
    if (r < item.weight) return item;
    r -= item.weight;
  }
  return REWARD_POOL[0];
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const adminKey = searchParams.get('admin') || '';
  const secret = process.env.REDEEM_SECRET;

  if (!secret || adminKey !== secret) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const dateKey = getDhakaDateKey();
  const code = generateRandomSignedCode(dateKey);
  const siteUrl = `https://crimson-rift.vercel.app/redeem?code=${encodeURIComponent(code)}`;

  return NextResponse.json(
    {
      ok: true,
      date: dateKey,
      code,
      shareLink: siteUrl,
      announcement: `🎁 **REDEEM CODE (${dateKey})**\nUse code **${code}** to claim a random reward!\nRedeem now: ${siteUrl}`
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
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
      return NextResponse.json({ ok: false, error: 'Please sign in at /login before claiming a daily redeem code.' }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    if (body.website) return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 });

    const username = cleanText(session.mc_username || body.username, 16);
    const enteredCode = cleanText(body.code, 32).toUpperCase();

    if (!isValidMcUsername(username)) {
      return NextResponse.json({ ok: false, error: 'Enter a valid Minecraft username (3-16 chars).' }, { status: 400 });
    }
    if (!enteredCode) {
      return NextResponse.json({ ok: false, error: 'Please enter today’s redeem code.' }, { status: 400 });
    }

    const dateKey = getDhakaDateKey();
    if (!verifyCode(enteredCode, dateKey)) {
      return NextResponse.json({ ok: false, error: 'Invalid or expired code. Check today’s Discord announcement!' }, { status: 400 });
    }

    const reward = rollReward();
    const sql = getSql();

    // Cheat-proof daily lock in Neon Postgres (blocks incognito / device switching!)
    if (sql) {
      await ensureTables(sql);
      const inserted = await sql`
        INSERT INTO redeem_claims (date_key, mc_username, code_used, reward_label, reward_rarity)
        VALUES (${dateKey}, ${username.toLowerCase()}, ${enteredCode}, ${reward.label}, ${reward.rarity})
        ON CONFLICT (date_key, mc_username) DO NOTHING
        RETURNING id
      `;
      if (inserted.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'This Minecraft username already claimed today’s reward!' },
          { status: 409 }
        );
      }
    }

    const command = reward.cmd(username);
    const embed = {
      title: `🎁 Daily Code Redeemed — ${dateKey}`,
      color: parseInt(reward.color.replace('#', ''), 16),
      fields: [
        { name: 'Player Username', value: `\`${username}\``, inline: true },
        { name: 'Code Used', value: `\`${enteredCode}\``, inline: true },
        { name: 'Rarity', value: reward.rarity, inline: true },
        { name: 'Random Reward', value: `**${reward.label}**`, inline: false },
        { name: 'Ready-to-Run Console Command', value: `\`\`\`\n${command}\n\`\`\``, inline: false }
      ],
      footer: { text: sql ? 'Crimson Rift • Verified unique claim in Neon DB' : 'Crimson Rift Daily Redeem' },
      timestamp: new Date().toISOString()
    };

    const webhookUrl = process.env.DISCORD_REDEEM_WEBHOOK_URL || process.env.DISCORD_ORDER_WEBHOOK_URL;
    const webhookSent = await sendDiscordEmbed(webhookUrl, embed);

    return NextResponse.json({
      ok: true,
      date: dateKey,
      code: enteredCode,
      reward: { label: reward.label, rarity: reward.rarity, color: reward.color },
      savedToDb: Boolean(sql),
      webhookSent
    });
  } catch (err) {
    console.error('Redeem API error:', err);
    return NextResponse.json({ ok: false, error: 'Could not redeem code. Please try again.' }, { status: 500 });
  }
}
