'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Gift,
  LogOut,
  Package,
  ShieldCheck,
  Sparkles,
  User
} from 'lucide-react';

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
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'verified':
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
    if (!Array.isArray(arr)) return [];
    return arr.map((i) => `${i.qty || 1}× ${i.id}`).join(', ');
  } catch {
    return '—';
  }
}

export default function PlayerAuthPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [claims, setClaims] = useState([]);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [mcUsername, setMcUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      const data = await res.json();
      if (data?.authenticated && data.user) {
        setUser(data.user);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setClaims(Array.isArray(data.claims) ? data.claims : []);
        if (pathname === '/login') {
          router.replace('/profile');
        }
      } else {
        setUser(null);
        setOrders([]);
        setClaims([]);
        if (pathname === '/profile') {
          router.replace('/login');
        }
      }
    } catch {
      setUser(null);
      if (pathname === '/profile') {
        router.replace('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload =
        mode === 'register'
          ? { action: 'register', mcUsername, email, password }
          : { action: 'login', identifier, password };

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Something went wrong. Please try again.');
        return;
      }
      setPassword('');
      router.replace('/profile');
      await loadSession();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', { method: 'DELETE' });
    setUser(null);
    setOrders([]);
    setClaims([]);
    setPassword('');
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-[#0B0B10] text-white relative overflow-hidden">
      {/* Subtle obsidian-crimson glow backdrop */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,rgba(255,30,66,0.16),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(255,107,53,0.10),transparent_45%)]" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 sm:py-14">
        <div className="flex items-center justify-between mb-8">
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
            {/* Profile Header */}
            <div className="rounded-3xl border border-white/10 bg-[#12121A]/90 backdrop-blur-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img
                  src={`https://mc-heads.net/avatar/${encodeURIComponent(user.mc_username)}/64`}
                  alt={user.mc_username}
                  className="h-16 w-16 rounded-2xl border border-[#FF1E42]/40 bg-black/40 shadow-lg"
                />
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#38D399] mb-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Player Account
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{user.mc_username}</h1>
                  <p className="text-sm text-white/60">{user.email} · Joined {formatDate(user.created_at)}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href="/store"
                  className="rounded-xl bg-[#FF1E42] hover:bg-[#e0183a] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition"
                >
                  Open Store
                </a>
                <a
                  href="/redeem"
                  className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition"
                >
                  Daily Redeem
                </a>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/80 p-5">
                <p className="text-xs uppercase tracking-wider text-white/50 font-bold mb-1">Total Orders</p>
                <p className="text-2xl font-black">{orders.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/80 p-5">
                <p className="text-xs uppercase tracking-wider text-white/50 font-bold mb-1">Redeems Claimed</p>
                <p className="text-2xl font-black text-[#FFB800]">{claims.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#12121A]/80 p-5 col-span-2 sm:col-span-1">
                <p className="text-xs uppercase tracking-wider text-white/50 font-bold mb-1">Server IP</p>
                <p className="text-sm font-mono font-bold text-[#FF6B35] truncate">crimsonrift.enderman.cloud</p>
              </div>
            </div>

            {/* Orders & Claims */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Package className="h-4 w-4 text-[#FF1E42]" />
                  <h2 className="text-base font-black uppercase tracking-wider">My Orders</h2>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-white/50 py-6">No orders found for {user.mc_username} yet.</p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((o) => (
                      <div key={o.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs font-bold text-white/80">{o.id}</span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${statusBadge(o.status)}`}>
                            {String(o.status || '').replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-white/60 mb-1">{parseItems(o.items_json)}</p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">
                            {o.currency === 'USD' ? `$${Number(o.total_usd || 0).toFixed(2)}` : `৳${o.total_bdt}`}
                            {' · '}
                            <span className="uppercase text-white/60">{o.payment_method}</span>
                          </span>
                          <span className="text-white/40">{formatDate(o.created_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#12121A]/85 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Gift className="h-4 w-4 text-[#FFB800]" />
                  <h2 className="text-base font-black uppercase tracking-wider">Redeem History</h2>
                </div>
                {claims.length === 0 ? (
                  <p className="text-sm text-white/50 py-6">No daily redeem rewards claimed yet.</p>
                ) : (
                  <div className="space-y-3">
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
            </div>
          </div>
        ) : (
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
                  ? 'Sign in to view your orders & redeem history.'
                  : 'Link your Minecraft username to track store orders & rewards.'}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-2xl bg-black/40 p-1 border border-white/10 mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === 'login' ? 'bg-[#FF1E42] text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === 'register' ? 'bg-[#FF1E42] text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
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
                    placeholder="you@example.com or Steve_123"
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
                    : 'Creating Account...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
