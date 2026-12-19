'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  LifeBuoy,
  Lock,
  LogOut,
  RefreshCw,
  ShoppingBag,
  Trash2
} from 'lucide-react';

export default function AdminDashboard() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState({ revenueBdt: 0, pendingOrders: 0, openTickets: 0, claimsToday: 0 });
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? '' : c)), 2500);
  };

  const copyText = async (text, msg = 'Copied!') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    showToast(msg);
  };

  const loadDashboard = async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await res.json();
      if (data.ok) {
        setAuthed(true);
        setStats(data.stats || {});
        setOrders(data.orders || []);
        setTickets(data.tickets || []);
        setClaims(data.claims || []);
      }
    } catch {
      showToast('Failed to load dashboard');
    } finally {
      setLoadingData(false);
      setChecking(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginErr('');
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLoginErr(data.error || 'Invalid password.');
        return;
      }
      setPassword('');
      await loadDashboard();
    } catch {
      setLoginErr('Network error. Try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin', { method: 'DELETE' });
    setAuthed(false);
    setGeneratedCode(null);
  };

  const updateStatus = async (type, id, status) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id, status })
      });
      const data = await res.json();
      if (data.ok) {
        showToast(`Updated ${id} → ${status}`);
        loadDashboard();
      } else {
        showToast(data.error || 'Update failed');
      }
    } catch {
      showToast('Network error');
    }
  };

  const deleteItem = async (type, id) => {
    const label = type === 'order' ? 'order' : 'ticket';
    if (!window.confirm(`Delete ${label} ${id} permanently from Neon DB?`)) return;
    try {
      const res = await fetch(`/api/admin?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.ok) {
        showToast(`Deleted ${id}`);
        loadDashboard();
      } else {
        showToast(data.error || 'Delete failed');
      }
    } catch {
      showToast('Network error');
    }
  };

  const createRandomCode = async () => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'new_code' })
      });
      const data = await res.json();
      if (data.ok) {
        setGeneratedCode(data);
        showToast(`Generated ${data.code}`);
      }
    } catch {
      showToast('Could not generate code');
    }
  };

  const parseItems = (jsonStr) => {
    try {
      return JSON.parse(jsonStr || '[]').map((i) => `${i.qty}× ${i.name}`).join(', ');
    } catch {
      return jsonStr;
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#09090d] text-white flex items-center justify-center text-sm font-bold text-slate-400">
        Loading Admin Portal...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen hero-modern text-white flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-70" />
        <div className="relative z-10 w-full max-w-sm hero-glass rounded-3xl p-7 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center">
            <img src="/server-icon.png" alt="Crimson Rift" className="h-12 w-12 object-contain mb-3" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-crimson/20 border border-crimson/40 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-rose-300 mb-2">
              <Lock className="h-3 w-3" />
              <span>Staff Only</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">Admin Login</h1>
            <p className="text-xs text-slate-400 mt-1">Manage orders, tickets, and daily redeem codes.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginErr && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs font-bold text-rose-200">
                {loginErr}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">Admin Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter ADMIN_PASSWORD"
                  className="w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 pr-11 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              disabled={loggingIn}
              type="submit"
              className="w-full hero-btn-primary rounded-2xl py-3 text-xs font-extrabold uppercase tracking-wider text-white disabled:opacity-60"
            >
              {loggingIn ? 'Verifying...' : 'Sign In'}
            </button>
          </form>

          <a href="/" className="block text-center text-xs font-bold text-slate-400 hover:text-white transition">
            ← Back to Website
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f9] text-slatehead">
      {toast && (
        <div className="fixed bottom-5 right-5 z-[90] rounded-2xl bg-[#101017] text-white px-4 py-2.5 text-xs font-bold shadow-2xl border border-goldcta/60 flex items-center gap-2">
          <Check className="h-3.5 w-3.5 text-goldcta" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Dark Bar */}
      <header className="bg-[#0C0C12] text-white border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/server-icon.png" alt="Crimson Rift" className="h-9 w-9 object-contain" />
            <div>
              <div className="text-sm font-black tracking-wide">CRIMSON RIFT ADMIN</div>
              <div className="text-[11px] text-slate-400">Neon Postgres Connected</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={createRandomCode}
              className="hero-btn-primary rounded-full px-4 py-2 text-xs font-extrabold text-white inline-flex items-center gap-1.5"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Generate Code</span>
            </button>
            <button
              type="button"
              onClick={loadDashboard}
              className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-white/10 hover:bg-rose-600 px-3 py-2 text-xs font-bold text-white transition inline-flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
        {/* Generated Code Banner */}
        {generatedCode && (
          <div className="rounded-3xl bg-[#101017] text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-goldcta/40 shadow-lg">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-goldcta">Fresh Daily Random Code ({generatedCode.date})</div>
              <div className="font-mono text-2xl font-black tracking-wider mt-1">{generatedCode.code}</div>
              <div className="text-xs text-slate-400 mt-1 break-all">{generatedCode.shareLink}</div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyText(generatedCode.announcement, 'Copied Discord announcement!')}
                className="rounded-xl bg-goldcta text-darkink px-4 py-2 text-xs font-black inline-flex items-center gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Announcement</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(generatedCode.code, 'Copied code!')}
                className="rounded-xl bg-white/10 hover:bg-white/20 text-white px-4 py-2 text-xs font-bold"
              >
                Copy Code
              </button>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Verified Revenue</div>
            <div className="text-2xl sm:text-3xl font-black text-riftemerald mt-1">৳{stats.revenueBdt}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pending Orders</div>
            <div className="text-2xl sm:text-3xl font-black text-crimson mt-1">{stats.pendingOrders}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Open Tickets</div>
            <div className="text-2xl sm:text-3xl font-black text-amber-500 mt-1">{stats.openTickets}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Redeems Today</div>
            <div className="text-2xl sm:text-3xl font-black text-slatehead mt-1">{stats.claimsToday}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${tab === 'orders' ? 'bg-[#101017] text-white' : 'bg-white border border-slate-200 text-slatehead'}`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${tab === 'tickets' ? 'bg-[#101017] text-white' : 'bg-white border border-slate-200 text-slatehead'}`}
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            <span>Tickets ({tickets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('claims')}
            className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${tab === 'claims' ? 'bg-[#101017] text-white' : 'bg-white border border-slate-200 text-slatehead'}`}
          >
            <Gift className="h-3.5 w-3.5" />
            <span>Redeem Claims ({claims.length})</span>
          </button>
        </div>

        {/* Orders Table */}
        {tab === 'orders' && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            {orders.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No orders in Neon DB yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <div key={o.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-crimson">{o.id}</span>
                        <span className="text-sm font-extrabold text-slatehead">{o.mc_username}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-600">{o.payment_method}</span>
                        <span className="text-xs font-black text-riftemerald">৳{o.total_bdt}</span>
                      </div>
                      <div className="text-xs text-slate-600">{parseItems(o.items_json)}</div>
                      {o.trx_id && (
                        <div className="text-[11px] font-mono text-slate-400">
                          Sender: {o.sender_number || '-'} • TrxID: {o.trx_id}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.commands?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => copyText(o.commands.join('\n'), 'Copied console command!')}
                          className="rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-[11px] font-bold text-slatehead inline-flex items-center gap-1"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy Cmd</span>
                        </button>
                      )}
                      <select
                        value={o.status}
                        onChange={(e) => updateStatus('order', o.id, e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-crimson"
                      >
                        <option value="pending_review">Pending</option>
                        <option value="verified">Verified</option>
                        <option value="delivered">Delivered</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteItem('order', o.id)}
                        title={`Delete ${o.id}`}
                        className="rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-rose-600 inline-flex items-center gap-1 text-[11px] font-bold transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tickets Table */}
        {tab === 'tickets' && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            {tickets.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No tickets in Neon DB yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <div key={t.id} className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-ember">{t.id}</span>
                        <span className="text-sm font-extrabold text-slatehead">{t.mc_username}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{t.category}</span>
                        {t.order_id && <span className="font-mono text-[10px] text-crimson">{t.order_id}</span>}
                      </div>
                      <div className="text-sm font-bold text-slatehead">{t.subject}</div>
                      <div className="text-xs text-slate-600 whitespace-pre-line">{t.message}</div>
                      <div className="text-[11px] text-slate-400">Contact: {t.contact}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) => updateStatus('ticket', t.id, e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-crimson"
                      >
                        <option value="open">Open</option>
                        <option value="replied">Replied</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteItem('ticket', t.id)}
                        title={`Delete ${t.id}`}
                        className="rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-rose-600 inline-flex items-center gap-1 text-[11px] font-bold transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Redeem Claims Table */}
        {tab === 'claims' && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            {claims.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No redeem claims in Neon DB yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {claims.map((c) => (
                  <div key={c.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-400">{c.date_key}</span>
                      <span className="font-extrabold text-slatehead">{c.mc_username}</span>
                      <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-[11px]">{c.code_used}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-crimson">{c.reward_label}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-500">{c.reward_rarity}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
