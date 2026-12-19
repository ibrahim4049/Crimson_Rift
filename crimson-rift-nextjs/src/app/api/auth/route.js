import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { ensureTables, getSql } from '@/lib/db';

const COOKIE_NAME = 'cr_user_session';
const SESSION_DAYS = 30;
const VALID_THEMES = new Set(['crimson', 'ember', 'emerald', 'gold', 'violet']);

function getSessionSecret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.REDEEM_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'crimson-rift-player-session-fallback'
  );
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!password || !stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function createSessionToken(user) {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payloadObj = {
    id: user.id,
    email: user.email,
    mc_username: user.mc_username,
    exp
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payloadB64).digest('hex');
  return `${payloadB64}.${sig}`;
}

function readSession(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value || '';
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payloadB64).digest('hex');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!data?.id || !data?.exp || Date.now() > Number(data.exp)) return null;
    return data;
  } catch {
    return null;
  }
}

function attachSessionCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60
  });
}

function validateMcUsername(username) {
  return /^[a-zA-Z0-9_]{3,16}$/.test(username);
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// GET /api/auth -> current player profile + live orders, redeem history & tickets
export async function GET(request) {
  const session = readSession(request);
  if (!session) {
    return NextResponse.json(
      { ok: true, authenticated: false, user: null, orders: [], claims: [], tickets: [] },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, error: 'Database not configured' }, { status: 500 });
  }

  try {
    await ensureTables(sql);
    const [userRows, orders, claims, tickets] = await Promise.all([
      sql`SELECT id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, created_at FROM users WHERE id = ${session.id} LIMIT 1`,
      sql`SELECT id, mc_username, payment_method, currency, total_bdt, total_usd, items_json, status, created_at FROM orders WHERE LOWER(mc_username) = LOWER(${session.mc_username}) ORDER BY created_at DESC LIMIT 30`,
      sql`SELECT id, date_key, mc_username, code_used, reward_label, reward_rarity, created_at FROM redeem_claims WHERE LOWER(mc_username) = LOWER(${session.mc_username}) ORDER BY created_at DESC LIMIT 30`,
      sql`SELECT id, category, order_id, subject, status, created_at FROM tickets WHERE LOWER(mc_username) = LOWER(${session.mc_username}) ORDER BY created_at DESC LIMIT 20`
    ]);

    const user = userRows[0] || null;
    if (!user) {
      const res = NextResponse.json(
        { ok: true, authenticated: false, user: null, orders: [], claims: [], tickets: [] },
        { headers: { 'Cache-Control': 'no-store' } }
      );
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    return NextResponse.json(
      { ok: true, authenticated: true, user, orders, claims, tickets },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Auth GET error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to load profile' }, { status: 500 });
  }
}

// POST /api/auth -> register or login
export async function POST(request) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, error: 'Database URL not configured' }, { status: 500 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }

  const action = String(body?.action || '').trim().toLowerCase();

  try {
    await ensureTables(sql);

    if (action === 'register') {
      const email = String(body?.email || '').trim().toLowerCase();
      const mcUsername = String(body?.mcUsername || '').trim();
      const password = String(body?.password || '');

      if (!validateMcUsername(mcUsername)) {
        return NextResponse.json(
          { ok: false, error: 'Minecraft username must be 3–16 characters (letters, numbers, underscore).' },
          { status: 400 }
        );
      }
      if (!validateEmail(email)) {
        return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json({ ok: false, error: 'Password must be at least 6 characters.' }, { status: 400 });
      }

      const existing = await sql`
        SELECT id, email, mc_username FROM users
        WHERE LOWER(email) = ${email} OR LOWER(mc_username) = LOWER(${mcUsername})
        LIMIT 1
      `;
      if (existing.length > 0) {
        const hit = existing[0];
        if (hit.email.toLowerCase() === email) {
          return NextResponse.json({ ok: false, error: 'An account with this email already exists.' }, { status: 409 });
        }
        return NextResponse.json({ ok: false, error: 'This Minecraft username is already registered.' }, { status: 409 });
      }

      const passwordHash = hashPassword(password);
      const inserted = await sql`
        INSERT INTO users (email, mc_username, password_hash, avatar_skin, banner_theme)
        VALUES (${email}, ${mcUsername}, ${passwordHash}, ${mcUsername}, 'crimson')
        RETURNING id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, created_at
      `;
      const user = inserted[0];
      const token = createSessionToken(user);
      const res = NextResponse.json({ ok: true, user });
      attachSessionCookie(res, token);
      return res;
    }

    if (action === 'login') {
      const identifier = String(body?.identifier || body?.email || '').trim();
      const password = String(body?.password || '');

      if (!identifier || !password) {
        return NextResponse.json({ ok: false, error: 'Enter your email/username and password.' }, { status: 400 });
      }

      const rows = await sql`
        SELECT id, email, mc_username, password_hash, avatar_skin, bio, discord_tag, banner_theme, created_at
        FROM users
        WHERE LOWER(email) = LOWER(${identifier}) OR LOWER(mc_username) = LOWER(${identifier})
        LIMIT 1
      `;
      const userRow = rows[0];
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        return NextResponse.json({ ok: false, error: 'Invalid credentials. Please try again.' }, { status: 401 });
      }

      const user = {
        id: userRow.id,
        email: userRow.email,
        mc_username: userRow.mc_username,
        avatar_skin: userRow.avatar_skin,
        bio: userRow.bio,
        discord_tag: userRow.discord_tag,
        banner_theme: userRow.banner_theme || 'crimson',
        created_at: userRow.created_at
      };
      const token = createSessionToken(user);
      const res = NextResponse.json({ ok: true, user });
      attachSessionCookie(res, token);
      return res;
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('Auth POST error:', err);
    return NextResponse.json({ ok: false, error: 'Authentication failed. Please try again.' }, { status: 500 });
  }
}

// PATCH /api/auth -> update player avatar skin, bio, discord tag, and banner theme
export async function PATCH(request) {
  const session = readSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Please sign in first.' }, { status: 401 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, error: 'Database URL not configured' }, { status: 500 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 });
  }

  try {
    await ensureTables(sql);
    const avatarSkinRaw = String(body?.avatarSkin || '').trim();
    const avatarSkin = avatarSkinRaw ? avatarSkinRaw.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16) : session.mc_username;
    const bio = String(body?.bio || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 160);
    const discordTag = String(body?.discordTag || '').trim().slice(0, 40);
    const themeRaw = String(body?.bannerTheme || 'crimson').toLowerCase();
    const bannerTheme = VALID_THEMES.has(themeRaw) ? themeRaw : 'crimson';

    const updated = await sql`
      UPDATE users
      SET avatar_skin = ${avatarSkin || session.mc_username},
          bio = ${bio || null},
          discord_tag = ${discordTag || null},
          banner_theme = ${bannerTheme}
      WHERE id = ${session.id}
      RETURNING id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, created_at
    `;

    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: 'Account not found.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, user: updated[0] });
  } catch (err) {
    console.error('Auth PATCH error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save profile.' }, { status: 500 });
  }
}

// DELETE /api/auth -> logout
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
