import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { ensureTables, getSql } from '@/lib/db';

const COOKIE_NAME = 'cr_user_session';
const SESSION_DAYS = 30;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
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

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtpCode(email, code) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${email.toLowerCase()}:${code}`)
    .digest('hex');
}

function safeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

async function sendResendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY is not configured in Vercel Environment Variables.' };
  }
  const from = process.env.EMAIL_FROM || 'Crimson Rift <onboarding@resend.dev>';

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from, to: [to], subject, html })
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    console.error('Resend email failed:', resp.status, errText);
    return { ok: false, error: 'Could not send verification email. Check email settings.' };
  }
  return { ok: true };
}

function buildOtpEmailHtml({ mcUsername, code }) {
  return `
  <div style="font-family:Arial,sans-serif;background:#09090d;color:#ffffff;padding:32px 20px;border-radius:16px;max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:20px;">
      <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,30,66,0.18);border:1px solid rgba(255,30,66,0.4);color:#ff6b81;font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;">Crimson Rift Verification</span>
    </div>
    <h1 style="margin:0 0 10px;font-size:22px;text-align:center;color:#ffffff;">Verify Your Email</h1>
    <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#b8beca;text-align:center;">
      Hey <strong style="color:#ffffff;">${mcUsername}</strong>, use the 6-digit code below to finish creating your Crimson Rift player account. This code expires in <strong>${OTP_EXPIRY_MINUTES} minutes</strong>.
    </p>
    <div style="background:#141520;border:1px solid rgba(255,30,66,0.45);border-radius:14px;padding:18px;text-align:center;margin-bottom:22px;">
      <div style="font-family:monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:#ffb800;">${code}</div>
    </div>
    <p style="margin:0;font-size:12px;color:#7e8696;text-align:center;">
      If you didn&apos;t request this code, you can safely ignore this email.
    </p>
  </div>`;
}

function buildConfirmationEmailHtml({ mcUsername, email }) {
  return `
  <div style="font-family:Arial,sans-serif;background:#09090d;color:#ffffff;padding:32px 20px;border-radius:16px;max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:20px;">
      <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(56,211,153,0.16);border:1px solid rgba(56,211,153,0.4);color:#38d399;font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;">Account Confirmed</span>
    </div>
    <h1 style="margin:0 0 10px;font-size:22px;text-align:center;color:#ffffff;">Welcome to Crimson Rift!</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#b8beca;text-align:center;">
      Your account <strong style="color:#ffffff;">${mcUsername}</strong> (${email}) has been verified and is now active.
    </p>
    <div style="background:#141520;border:1px solid rgba(255,255,255,0.12);border-radius:14px;padding:16px;margin-bottom:20px;font-size:13px;color:#d6dae3;line-height:1.7;">
      <div><strong>Server IP:</strong> <code style="color:#ffb800;">crimsonrift.enderman.cloud</code></div>
      <div><strong>Version:</strong> Paper 1.21.11 (Java 21)</div>
      <div><strong>Website:</strong> <a href="https://crimson-rift.vercel.app/profile" style="color:#ff4d6d;text-decoration:none;">Open Player Profile</a></div>
    </div>
    <div style="text-align:center;">
      <a href="https://crimson-rift.vercel.app/profile" style="display:inline-block;background:linear-gradient(135deg,#ff1e42,#ff6b35);color:#ffffff;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;padding:12px 24px;border-radius:999px;text-decoration:none;">Customize Your Profile</a>
    </div>
  </div>`;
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
  if (!safeHexEqual(sig, expected)) return null;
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
      sql`SELECT id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, email_verified, created_at FROM users WHERE id = ${session.id} LIMIT 1`,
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

// POST /api/auth -> send_code, verify_code, login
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

    // Step 1: Send 6-digit verification code to email
    if (action === 'send_code' || action === 'register') {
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

      const code = generateOtpCode();
      const codeHash = hashOtpCode(email, code);
      const passwordHash = hashPassword(password);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

      await sql`
        INSERT INTO email_verifications (email, mc_username, password_hash, code_hash, attempts, expires_at)
        VALUES (${email}, ${mcUsername}, ${passwordHash}, ${codeHash}, 0, ${expiresAt})
        ON CONFLICT (email) DO UPDATE SET
          mc_username = EXCLUDED.mc_username,
          password_hash = EXCLUDED.password_hash,
          code_hash = EXCLUDED.code_hash,
          attempts = 0,
          expires_at = EXCLUDED.expires_at,
          created_at = NOW()
      `;

      const mailRes = await sendResendEmail({
        to: email,
        subject: `${code} is your Crimson Rift verification code`,
        html: buildOtpEmailHtml({ mcUsername, code })
      });

      if (!mailRes.ok) {
        return NextResponse.json({ ok: false, error: mailRes.error }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        step: 'verify',
        email,
        expiresMinutes: OTP_EXPIRY_MINUTES
      });
    }

    // Step 2: Verify 6-digit code, create verified user, and send confirmation email
    if (action === 'verify_code') {
      const email = String(body?.email || '').trim().toLowerCase();
      const code = String(body?.code || '').replace(/\D/g, '').slice(0, 6);

      if (!validateEmail(email) || code.length !== 6) {
        return NextResponse.json({ ok: false, error: 'Enter the 6-digit verification code from your email.' }, { status: 400 });
      }

      const pendingRows = await sql`
        SELECT email, mc_username, password_hash, code_hash, attempts, expires_at
        FROM email_verifications
        WHERE email = ${email}
        LIMIT 1
      `;
      const pending = pendingRows[0];
      if (!pending) {
        return NextResponse.json({ ok: false, error: 'No verification request found. Please request a new code.' }, { status: 404 });
      }

      if (new Date(pending.expires_at).getTime() < Date.now()) {
        await sql`DELETE FROM email_verifications WHERE email = ${email}`;
        return NextResponse.json({ ok: false, error: 'Verification code expired. Please request a new code.' }, { status: 400 });
      }

      if (Number(pending.attempts || 0) >= MAX_OTP_ATTEMPTS) {
        await sql`DELETE FROM email_verifications WHERE email = ${email}`;
        return NextResponse.json({ ok: false, error: 'Too many wrong attempts. Please request a new code.' }, { status: 429 });
      }

      const expectedHash = hashOtpCode(email, code);
      if (!safeHexEqual(expectedHash, pending.code_hash)) {
        await sql`UPDATE email_verifications SET attempts = attempts + 1 WHERE email = ${email}`;
        return NextResponse.json({ ok: false, error: 'Invalid verification code. Please check your inbox.' }, { status: 400 });
      }

      // Final duplicate check before creating user
      const existing = await sql`
        SELECT id FROM users
        WHERE LOWER(email) = ${email} OR LOWER(mc_username) = LOWER(${pending.mc_username})
        LIMIT 1
      `;
      if (existing.length > 0) {
        await sql`DELETE FROM email_verifications WHERE email = ${email}`;
        return NextResponse.json({ ok: false, error: 'Account already exists. Please sign in.' }, { status: 409 });
      }

      const inserted = await sql`
        INSERT INTO users (email, mc_username, password_hash, avatar_skin, banner_theme, email_verified)
        VALUES (${email}, ${pending.mc_username}, ${pending.password_hash}, ${pending.mc_username}, 'crimson', TRUE)
        RETURNING id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, email_verified, created_at
      `;
      const user = inserted[0];

      await sql`DELETE FROM email_verifications WHERE email = ${email}`;

      // Send welcome / confirmation email (non-blocking for login)
      await sendResendEmail({
        to: email,
        subject: 'Welcome to Crimson Rift — Your account is verified!',
        html: buildConfirmationEmailHtml({ mcUsername: user.mc_username, email })
      }).catch(() => {});

      const token = createSessionToken(user);
      const res = NextResponse.json({ ok: true, user, confirmedEmailSent: true });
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
        SELECT id, email, mc_username, password_hash, avatar_skin, bio, discord_tag, banner_theme, email_verified, created_at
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
        email_verified: Boolean(userRow.email_verified),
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
          bio = ${bio},
          discord_tag = ${discordTag},
          banner_theme = ${bannerTheme}
      WHERE id = ${session.id}
      RETURNING id, email, mc_username, avatar_skin, bio, discord_tag, banner_theme, email_verified, created_at
    `;

    return NextResponse.json({ ok: true, user: updated[0] });
  } catch (err) {
    console.error('Auth PATCH error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save profile' }, { status: 500 });
  }
}

// DELETE /api/auth -> logout
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
