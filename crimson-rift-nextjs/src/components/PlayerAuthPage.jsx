'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  LifeBuoy,
  LogOut,
  Package,
  Palette,
  Save,
  ShieldCheck,
  Sparkles,
  User
} from 'lucide-react';

const SERVER_IP = 'crimsonrift.enderman.cloud';
const DISCORD_URL = 'https://discord.gg/azYHqp6nha';

const PRESET_AVATARS = [
  { id: 'Steve', label: 'Steve' },
  { id: 'Alex', label: 'Alex' },
  { id: 'Notch', label: 'Notch' },
  { id: 'Herobrine', label: 'Herobrine' },
  { id: 'Technoblade', label: 'Techno' },
  { id: 'Dream', label: 'Dream' },
  { id: 'MHF_Enderman', label: 'Enderman' },
  { id: 'MHF_Creeper', label: 'Creeper' },
  { id: 'MHF_Blaze', label: 'Blaze' },
  { id: 'MHF_Skeleton', label: 'Skeleton' }
];

const BANNER_THEMES = {
  crimson: {
    label: 'Crimson',
    swatch: '#FF1E42',
    gradient: 'from-[#FF1E42]/35 via-[#1a0d14] to-[#12121A]',
    ring: 'border-[#FF1E42]/50'
  },
  ember: {
    label: 'Ember',
    swatch: '#FF6B35',
    gradient: 'from-[#FF6B35]/35 via-[#1d120c] to-[#12121A]',
    ring: 'border-[#FF6B35]/50'
  },
  emerald: {
    label: 'Emerald',
    swatch: '#38D399',
    gradient: 'from-[#38D399]/30 via-[#0d1c17] to-[#12121A]',
    ring: 'border-[#38D399]/50'
  },
  gold: {
    label: 'Gold',
    swatch: '#FFB800',
    gradient: 'from-[#FFB800]/30 via-[#1c170b] to-[#12121A]',
    ring: 'border-[#FFB800]/50'
  },
  violet: {
    label: 'Void',
    swatch: '#8B5CF6',
    gradient: 'from-[#8B5CF6]/35 via-[#151024] to-[#12121A]',
    ring: 'border-[#8B5CF6]/50'
  }
};

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return iso;
  }
}

function statusBadge(status) {
  switch (status) {
    case 'delivered':
    case 'closed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'verified':
    case 'replied':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'rejected':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
}

function parseItems(itemsJson) {
  try {
    const arr = JSON.parse(itemsJson || '[]');
    if (!Array.isArray(arr)) return '—';
    return arr.map((i) => `${i.qty || 1}× ${i.name || i.id}`).join(', ');
  } catch {
    return '—';
  }
}

function detectRank(orders) {
  const active = orders.filter((o) => o.status === 'verified' || o.status === 'delivered');
  const joined = active.map((o) => String(o.items_json || '').toLowerCase()).join(' ');
  if (joined.includes('riftlord')) return { name: 'RIFTLORD', color: 'text-[#FFB800] border-[#FFB800]/40 bg-[#FFB800]/15' };
  if (joined.includes('crimson')) return { name: 'CRIMSON', color: 'text-[#FF1E42] border-[#FF1E42]/40 bg-[#FF1E42]/15' };
  if (joined.includes('ember')) return { name: 'EMBER', color: 'text-[#FF6B35] border-[#FF6B35]/40 bg-[#FF6B35]/15' };
  return { name: 'DRIFTER', color: 'text-slate-300 border-white/20 bg-white/10' };
}

export default function PlayerAuthPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [claims, setClaims] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [tab, setTab] = useState('overview'); // 'overview' | 'orders' | 'redeems' | 'tickets' | 'customize'
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [mcUsername, setMcUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Customization states
  const [avatarSkin, setAvatarSkin] = useState('');
  const [customSkinInput, setCustomSkinInput] = useState('');
  const [bio, setBio] = useState('');
  const [discordTag, setDiscordTag] = useState('');
  const [bannerTheme, setBannerTheme] = useState('crimson');
  const [savingProfile, setSavingProfile] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [verifyStep, setVerifyStep] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? '' : c)), 2500);
  };

  const broadcastAuthSync = () => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('crimson_rift_sync');
        bc.postMessage({ type: 'AUTH_UPDATED', at: Date.now() });
        bc.close();
      }
    } catch {}
  };

  const loadSession = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      const data = await res.json();
      if (data?.authenticated && data.user) {
        setUser(data.user);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setClaims(Array.isArray(data.claims) ? data.claims : []);
        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
        if (!silent) {
          setAvatarSkin(data.user.avatar_skin || data.user.mc_username);
          setCustomSkinInput(data.user.avatar_skin || data.user.mc_username);
          setBio(data.user.bio || '');
          setDiscordTag(data.user.discord_tag || '');
          setBannerTheme(BANNER_THEMES[data.user.banner_theme] ? data.user.banner_theme : 'crimson');
        }
        if (pathname === '/login') {
          router.replace('/profile');
        }
      } else {
        setUser(null);
        setOrders([]);
        setClaims([]);
        setTickets([]);
        if (pathname === '/profile') {
          router.replace('/login');
        }
      }
    } catch {
      if (!silent) setUser(null);
      if (!silent && pathname === '/profile') {
        router.replace('/login');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    loadSession(false);
  }, [loadSession]);

  // Real-time profile sync (orders, redeems, tickets & status updates every 12s)
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadSession(true);
    }, 12000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') loadSession(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [user, loadSession]);

  const rank = useMemo(() => detectRank(orders), [orders]);
  const totalSpentBdt = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'verified' || o.status === 'delivered')
        .reduce((sum, o) => sum + Number(o.total_bdt || 0), 0),
    [orders]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      if (mode === 'register' && !verifyStep) {
        const res = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'send_code', mcUsername, email, password })
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setError(data?.error || 'Could not send verification code.');
          return;
        }
        setVerifyEmail(data.email || email);
        setOtpCode('');
        setVerifyStep(true);
        setInfoMsg(`6-digit code sent to ${data.email || email}. Check your inbox & spam folder.`);
        return;
      }

      if (mode === 'register' && verifyStep) {
        const res = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify_code', email: verifyEmail || email, code: otpCode })
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setError(data?.error || 'Invalid verification code.');
          return;
        }
        setPassword('');
        setOtpCode('');
        setVerifyStep(false);
        broadcastAuthSync();
        router.replace('/profile');
        await loadSession();
        showToast('Email verified! Confirmation sent to your Gmail.');
        return;
      }

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', identifier, password })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Something went wrong. Please try again.');
        return;
      }
      setPassword('');
      broadcastAuthSync();
      router.replace('/profile');
      await loadSession();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_code', mcUsername, email: verifyEmail || email, password })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not resend code.');
        return;
      }
      setInfoMsg(`New 6-digit code sent to ${data.email || verifyEmail || email}.`);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avatarSkin: avatarSkin || user?.mc_username,
          bio,
          discordTag,
          bannerTheme
        })
      });
      const data = await res.json();
      if (res.ok && data?.ok && data.user) {
        setUser(data.user);
        showToast('Profile saved!');
        broadcastAuthSync();
      } else {
        showToast(data?.error || 'Could not save profile');
      }
    } catch {
      showToast('Network error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    broadcastAuthSync();
    setUser(null);
    setOrders([]);
    setClaims([]);
    setTickets([]);
    setPassword('');
    router.replace('/login');
  };

  const copyIp = async () => {
    try {
      await navigator.clipboard.writeText(SERVER_IP);
    } catch {}
    showToast(`Copied ${SERVER_IP}`);
  };

  const activeTheme = BANNER_THEMES[bannerTheme] || BANNER_THEMES.crimson;
  const activeAvatar = user ? user.avatar_skin || user.mc_username : 'Steve';

  return (
    <div className="min-h-screen bg-[#0B0B10] text-white relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,rgba(255,30,66,0.16),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(255,107,53,0.10),transparent_45%)]" />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#14141F] border border-emerald-500/40 px-4 py-2 text-xs font-extrabold text-emerald-300 shadow-2xl inline-flex items-center gap-2">
          <Check className="h-3.5 w-3.5" />
          <span>{toast}</span>
        </div>
      )}

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8 sm:py-12">
        {/* Top Navigation */}
        <div className="flex items-center justify-between mb-6">
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/90 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Crimson Rift
          </a>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-200 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-[#12121A]/80 backdrop-blur-xl p-12 text-center text-white/60 text-sm">
            Loading your account...
          </div>
        ) : user ? (
          <div className="space-y-6">
            {/* Hero Profile Banner */}
            <div className={`rounded-3xl border ${activeTheme.ring} bg-gradient-to-br ${activeTheme.gradient} backdrop-blur-xl p-6 sm:p-8 shadow-2xl`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="relative shrink-0">
                    <img
                      src={`https://mc-heads.net/avatar/${encodeURIComponent(activeAvatar)}/96`}
                      alt={user.mc_username}
                      className={`h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border-2 ${activeTheme.ring} bg-black/50 shadow-xl`}
                    />
                    <button
                      type="button"
                      onClick={() => setTab('customize')}
                      title="Change Avatar"
                      className="absolute -bottom-2 -right-2 h-8 w-8 rounded-xl bg-[#101018] border border-white/20 hover:border-white/50 flex items-center justify-center text-white shadow-lg transition"
                    >
                      <Palette className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${rank.color}`}>
                        <Crown className="h-3 w-3" />
                        {rank.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{user.mc_username}</h1>
                    <p className="text-xs sm:text-sm text-white/65 mt-0.5">
                      {user.email}
                      {user.discord_tag ? ` · Discord: ${user.discord_tag}` : ''}
                      {' · Joined '}
                      {formatDate(user.created_at)}
                    </p>
                    {user.bio && (
                      <p className="text-xs text-white/80 mt-2 max-w-lg italic">“{user.bio}”</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab('customize')}
                    className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-1.5 transition"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    Customize
                  </button>
                  <a
                    href="/store"
                    className="rounded-xl bg-[#FF1E42] hover:bg-[#e0183a] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition"
                  >
                    Store
                  </a>
                  <a
                    href="/redeem"
                    className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition"
                  >
                    Redeem
                  </a>
                </div>
              </div>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/85 p-5">
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold mb-1">Total Orders</p>
                <p className="text-2xl font-black">{orders.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/85 p-5">
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold mb-1">Total Spent</p>
                <p className="text-2xl font-black text-emerald-300">৳{totalSpentBdt}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/85 p-5">
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold mb-1">Redeems Claimed</p>
                <p className="text-2xl font-black text-[#FFB800]">{claims.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/85 p-5">
                <p className="text-[11px] uppercase tracking-wider text-white/50 font-bold mb-1">Support Tickets</p>
                <p className="text-2xl font-black text-sky-300">{tickets.length}</p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'overview', label: 'Overview', icon: User },
                { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
                { id: 'redeems', label: `Redeems (${claims.length})`, icon: Gift },
                { id: 'tickets', label: `Tickets (${tickets.length})`, icon: LifeBuoy },
                { id: 'customize', label: 'Customize Avatar & Profile', icon: Palette }
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-[#FF1E42] border-[#FF1E42] text-white'
                        : 'bg-white/[0.05] border-white/10 text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab: Overview */}
            {tab === 'overview' && (
              <div className="grid md:grid-cols-2 gap-6">
                <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6 space-y-4">
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">Quick Connect</h2>
                  <button
                    type="button"
                    onClick={copyIp}
                    className="w-full rounded-2xl border border-white/10 bg-black/30 hover:bg-black/45 p-4 flex items-center justify-between gap-3 transition text-left"
                  >
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-white/50 font-bold">Server IP (Paper 1.21.11)</div>
                      <div className="font-mono text-sm font-black text-[#FF6B35] mt-0.5">{SERVER_IP}</div>
                    </div>
                    <Copy className="h-4 w-4 text-white/60 shrink-0" />
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href="/vote"
                      className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-center text-xs font-extrabold transition"
                    >
                      Vote Daily
                    </a>
                    <a
                      href={DISCORD_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-[#5865F2] hover:bg-[#4752C4] py-2.5 text-center text-xs font-extrabold inline-flex items-center justify-center gap-1 transition"
                    >
                      <span>Discord</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6 space-y-3">
                  <h2 className="text-sm font-black uppercase tracking-wider text-white">Recent Activity</h2>
                  {orders.length === 0 && claims.length === 0 ? (
                    <p className="text-sm text-white/50 py-4">No orders or redeem rewards yet — visit the Store or grab a daily code from Discord!</p>
                  ) : (
                    <div className="space-y-2.5">
                      {orders.slice(0, 2).map((o) => (
                        <div key={o.id} className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-white/85">{o.id}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadge(o.status)}`}>
                            {String(o.status).replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                      {claims.slice(0, 2).map((c) => (
                        <div key={c.id} className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <span className="font-bold text-amber-300">{c.reward_label}</span>
                          <span className="text-white/40">{c.date_key}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Orders */}
            {tab === 'orders' && (
              <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6">
                {orders.length === 0 ? (
                  <p className="text-sm text-white/50 py-8 text-center">No orders found for {user.mc_username} yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    {orders.map((o) => (
                      <div key={o.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs font-black text-[#FF6B35]">{o.id}</span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${statusBadge(o.status)}`}>
                            {String(o.status || '').replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-white/70 mb-1.5">{parseItems(o.items_json)}</p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">
                            {o.currency === 'USD' ? `$${Number(o.total_usd || 0).toFixed(2)}` : `৳${o.total_bdt}`}
                            {' · '}
                            <span className="uppercase text-white/55">{o.payment_method}</span>
                          </span>
                          <span className="text-white/40">{formatDate(o.created_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Redeems */}
            {tab === 'redeems' && (
              <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6">
                {claims.length === 0 ? (
                  <p className="text-sm text-white/50 py-8 text-center">No daily redeem rewards claimed yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    {claims.map((c) => (
                      <div key={c.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-sm font-bold text-white">{c.reward_label}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FFB800]">
                            <Sparkles className="h-3 w-3" />
                            {c.reward_rarity}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-white/50">
                          <span className="font-mono">{c.code_used}</span>
                          <span>{c.date_key}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Tickets */}
            {tab === 'tickets' && (
              <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6">
                {tickets.length === 0 ? (
                  <p className="text-sm text-white/50 py-8 text-center">No support tickets opened yet.</p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((tk) => (
                      <div key={tk.id} className="rounded-2xl border border-white/10 bg-black/25 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-sky-300">{tk.id}</span>
                            <span className="text-xs font-bold text-white">{tk.subject}</span>
                          </div>
                          <p className="text-[11px] text-white/50 mt-0.5">
                            {tk.category}
                            {tk.order_id ? ` · Order ${tk.order_id}` : ''}
                            {' · '}
                            {formatDate(tk.created_at)}
                          </p>
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${statusBadge(tk.status)}`}>
                          {tk.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Customize Avatar & Profile */}
            {tab === 'customize' && (
              <form onSubmit={handleSaveProfile} className="rounded-3xl border border-white/10 bg-[#12121A]/90 p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                  <div>
                    <h2 className="text-lg font-black">Customize Player Profile</h2>
                    <p className="text-xs text-white/60 mt-0.5">Choose your favorite Minecraft avatar, banner theme, bio, and Discord tag.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={`https://mc-heads.net/avatar/${encodeURIComponent(avatarSkin || user.mc_username)}/64`}
                      alt="Preview"
                      className={`h-14 w-14 rounded-2xl border-2 ${activeTheme.ring} bg-black/40`}
                    />
                    <div className="text-xs">
                      <div className="font-bold text-white">Live Preview</div>
                      <div className="font-mono text-white/60">{avatarSkin || user.mc_username}</div>
                    </div>
                  </div>
                </div>

                {/* Preset Minecraft Avatars */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-white/70 mb-3">
                    Pick a Minecraft Avatar
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarSkin(user.mc_username);
                        setCustomSkinInput(user.mc_username);
                      }}
                      className={`rounded-2xl border p-2.5 flex flex-col items-center gap-1.5 transition ${
                        avatarSkin.toLowerCase() === user.mc_username.toLowerCase()
                          ? 'border-[#FF1E42] bg-[#FF1E42]/15'
                          : 'border-white/10 bg-black/25 hover:border-white/30'
                      }`}
                    >
                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(user.mc_username)}/48`}
                        alt={user.mc_username}
                        className="h-11 w-11 rounded-xl"
                      />
                      <span className="text-[10px] font-bold truncate max-w-full">My Skin</span>
                    </button>

                    {PRESET_AVATARS.map((av) => {
                      const selected = avatarSkin.toLowerCase() === av.id.toLowerCase();
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => {
                            setAvatarSkin(av.id);
                            setCustomSkinInput(av.id);
                          }}
                          className={`rounded-2xl border p-2.5 flex flex-col items-center gap-1.5 transition ${
                            selected
                              ? 'border-[#FF1E42] bg-[#FF1E42]/15'
                              : 'border-white/10 bg-black/25 hover:border-white/30'
                          }`}
                        >
                          <img
                            src={`https://mc-heads.net/avatar/${encodeURIComponent(av.id)}/48`}
                            alt={av.label}
                            className="h-11 w-11 rounded-xl"
                          />
                          <span className="text-[10px] font-bold truncate max-w-full">{av.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Minecraft Skin Username */}
                  <div className="mt-4 flex flex-col sm:flex-row gap-2">
                    <input
                      value={customSkinInput}
                      onChange={(e) => setCustomSkinInput(e.target.value)}
                      placeholder="Or enter any Minecraft username for custom skin..."
                      className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder-white/35 focus:border-[#FF1E42] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = customSkinInput.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
                        if (clean) setAvatarSkin(clean);
                      }}
                      className="rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-extrabold text-white transition"
                    >
                      Preview Skin
                    </button>
                  </div>
                </div>

                {/* Banner Theme */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-white/70 mb-2.5">
                    Profile Banner Theme
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(BANNER_THEMES).map(([key, t]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBannerTheme(key)}
                        className={`rounded-full border px-4 py-2 text-xs font-extrabold inline-flex items-center gap-2 transition ${
                          bannerTheme === key
                            ? 'border-white bg-white/15 text-white'
                            : 'border-white/15 bg-black/25 text-white/65 hover:text-white'
                        }`}
                      >
                        <span className="h-3 w-3 rounded-full" style={{ background: t.swatch }} />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bio & Discord */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-white/70 mb-1.5">
                      Discord Username / Tag
                    </label>
                    <input
                      value={discordTag}
                      onChange={(e) => setDiscordTag(e.target.value)}
                      placeholder="e.g. ifatibrahim"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-white/70 mb-1.5">
                      Short Player Bio
                    </label>
                    <input
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      maxLength={160}
                      placeholder="Survival builder & BedWars grinder..."
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  disabled={savingProfile}
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] hover:opacity-95 disabled:opacity-60 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-2 shadow-lg transition"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Login / Sign Up Card */
          <div className="max-w-md mx-auto rounded-3xl border border-white/10 bg-[#12121A]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-[#FF1E42]/15 border border-[#FF1E42]/35 flex items-center justify-center mb-3">
                <User className="h-6 w-6 text-[#FF1E42]" />
              </div>
              <h1 className="text-2xl font-black tracking-tight">
                {mode === 'login' ? 'Welcome Back' : 'Create Player Account'}
              </h1>
              <p className="text-sm text-white/60 mt-1">
                {mode === 'login'
                  ? 'Sign in to customize your avatar & track orders.'
                  : 'Link your Minecraft username to unlock your profile.'}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-2xl bg-black/40 p-1 border border-white/10 mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setVerifyStep(false); setError(''); setInfoMsg(''); }}
                className={`rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === 'login' ? 'bg-[#FF1E42] text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setVerifyStep(false); setError(''); setInfoMsg(''); }}
                className={`rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === 'register' ? 'bg-[#FF1E42] text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && verifyStep ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed">
                    We sent a <strong>6-digit verification code</strong> to <strong className="text-white">{verifyEmail || email}</strong>. Enter it below within 10 minutes.
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full rounded-xl border border-[#FF1E42]/50 bg-black/50 px-4 py-3 text-center text-2xl font-mono font-black tracking-[0.45em] text-[#FFB800] placeholder-white/20 focus:border-[#FF1E42] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => { setVerifyStep(false); setOtpCode(''); setError(''); setInfoMsg(''); }}
                      className="text-white/60 hover:text-white transition"
                    >
                      ← Change Email
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleResendCode}
                      className="text-[#FF6B35] hover:text-[#FFB800] disabled:opacity-50 transition"
                    >
                      Resend Code
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {mode === 'register' ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                          Minecraft Username
                        </label>
                        <input
                          type="text"
                          required
                          value={mcUsername}
                          onChange={(e) => setMcUsername(e.target.value)}
                          placeholder="Steve_123"
                          className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                          Email Address (Gmail)
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@gmail.com"
                          className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                        Email or Minecraft Username
                      </label>
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="you@gmail.com or Steve_123"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-white/30 focus:border-[#FF1E42] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                        aria-label="Toggle password visibility"
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {infoMsg && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
                  {infoMsg}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] hover:opacity-95 disabled:opacity-60 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing In...'
                    : verifyStep
                    ? 'Verifying Code...'
                    : 'Sending Code...'
                  : mode === 'login'
                  ? 'Sign In'
                  : verifyStep
                  ? 'Verify & Create Account'
                  : 'Send Verification Code'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
