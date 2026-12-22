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
  Link2,
  Lock,
  LogOut,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users
} from 'lucide-react';

export default function AdminDashboard() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState({ revenueBdt: 0, pendingOrders: 0, openTickets: 0, claimsToday: 0, totalUsers: 0 });
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [claims, setClaims] = useState([]);
  const [users, setUsers] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [storeItems, setStoreItems] = useState([]);
  const [voteSites, setVoteSites] = useState([]);

  const [loadingData, setLoadingData] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [toast, setToast] = useState('');

  // Form states
  const [updForm, setUpdForm] = useState({ version: 'v1.5', tag: 'Update', color: '#FF1E42', title: '', summary: '', highlights: '' });
  const [itemForm, setItemForm] = useState({ name: '', category: 'extra', priceBdt: '', priceUsd: '', badge: '', description: '' });
  const [voteForm, setVoteForm] = useState({ name: '', url: '', reward: '1× Lucky Crate Key' });
  const [savingForm, setSavingForm] = useState(false);
  const [editingUpdateId, setEditingUpdateId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingVoteId, setEditingVoteId] = useState(null);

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

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [winterParticles, setWinterParticles] = useState(true);
  const [togglingSnow, setTogglingSnow] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  const toggleWinterParticles = async () => {
    const nextVal = !winterParticles;
    setTogglingSnow(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'settings', key: 'winter_particles', value: nextVal })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setWinterParticles(nextVal);
        broadcastSync('CONTENT_UPDATED');
        showToast(nextVal ? 'Winter particles ON' : 'Winter particles OFF');
      } else {
        showToast(data?.error || 'Could not update setting');
      }
    } catch {
      showToast('Network error');
    } finally {
      setTogglingSnow(false);
    }
  };

  const broadcastSync = (type) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('crimson_rift_sync');
        bc.postMessage({ type, at: Date.now() });
        bc.close();
      }
    } catch {}
  };

  const loadDashboard = async (silent = false) => {
    if (!silent) setLoadingData(true);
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
        setUsers(data.users || []);
        setUpdates(data.updates || []);
        setStoreItems(data.storeItems || []);
        setVoteSites(data.voteSites || []);
        if (data.settings && typeof data.settings.winterParticles === 'boolean') setWinterParticles(data.settings.winterParticles);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch {
      if (!silent) showToast('Failed to load dashboard');
    } finally {
      if (!silent) setLoadingData(false);
      setChecking(false);
    }
  };

  useEffect(() => {
    loadDashboard(false);
  }, []);

  useEffect(() => {
    if (!authed || !autoRefresh) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadDashboard(true);
      }
    }, 10000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') loadDashboard(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [authed, autoRefresh]);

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
        loadDashboard(true);
        broadcastSync('CONTENT_UPDATED');
      } else {
        showToast(data.error || 'Update failed');
      }
    } catch {
      showToast('Network error');
    }
  };

  const deleteItem = async (type, id, label = id) => {
    if (!window.confirm(`Delete ${type.replace('_', ' ')} "${label}" permanently from Neon DB?`)) return;
    try {
      const res = await fetch(`/api/admin?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.ok) {
        showToast(`Deleted ${label}`);
        loadDashboard(true);
        broadcastSync('CONTENT_UPDATED');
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
      } else {
        showToast(data.error || 'Failed to generate');
      }
    } catch {
      showToast('Network error');
    }
  };

  const submitUpdate = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      const res = await fetch('/api/admin', {
        method: editingUpdateId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingUpdateId
            ? { type: 'update', id: editingUpdateId, ...updForm }
            : { action: 'add_update', ...updForm }
        )
      });
      const data = await res.json();
      if (data.ok) {
        setEditingUpdateId(null);
        setUpdForm({ version: 'v1.5', tag: 'Update', color: '#FF1E42', title: '', summary: '', highlights: '' });
        showToast(editingUpdateId ? 'Update saved!' : 'Update published!');
        loadDashboard(true);
        broadcastSync('CONTENT_UPDATED');
      } else {
        showToast(data.error || 'Failed to add update');
      }
    } catch {
      showToast('Network error');
    } finally {
      setSavingForm(false);
    }
  };

  const submitStoreItem = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      const res = await fetch('/api/admin', {
        method: editingItemId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingItemId
            ? { type: 'store_item', id: editingItemId, ...itemForm }
            : { action: 'add_store_item', ...itemForm }
        )
      });
      const data = await res.json();
      if (data.ok) {
        setEditingItemId(null);
        setItemForm({ name: '', category: 'extra', priceBdt: '', priceUsd: '', badge: '', description: '' });
        showToast(editingItemId ? 'Store item saved!' : 'Store item added!');
        loadDashboard(true);
        broadcastSync('CONTENT_UPDATED');
      } else {
        showToast(data.error || 'Failed to add item');
      }
    } catch {
      showToast('Network error');
    } finally {
      setSavingForm(false);
    }
  };

  const submitVoteSite = async (e) => {
    e.preventDefault();
    setSavingForm(true);
    try {
      const res = await fetch('/api/admin', {
        method: editingVoteId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingVoteId
            ? { type: 'vote_site', id: editingVoteId, ...voteForm }
            : { action: 'add_vote_site', ...voteForm }
        )
      });
      const data = await res.json();
      if (data.ok) {
        setEditingVoteId(null);
        setVoteForm({ name: '', url: '', reward: '1× Lucky Crate Key' });
        showToast(editingVoteId ? 'Vote link saved!' : 'Vote link added!');
        loadDashboard(true);
        broadcastSync('CONTENT_UPDATED');
      } else {
        showToast(data.error || 'Failed to add vote link');
      }
    } catch {
      showToast('Network error');
    } finally {
      setSavingForm(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0c0c10] text-white flex items-center justify-center">
        <div className="text-sm font-bold text-slate-400">Loading Admin Panel...</div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#0c0c10] text-white flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl bg-white/[0.04] border border-white/10 p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-crimson/20 border border-crimson/40 flex items-center justify-center text-crimson">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Crimson Rift Admin</h1>
              <p className="text-xs text-slate-400">Staff access only • Neon DB + CMS</p>
            </div>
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
            ← Back to Crimson Rift
          </a>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'tickets', label: `Tickets (${tickets.length})`, icon: LifeBuoy },
    { id: 'claims', label: `Redeems (${claims.length})`, icon: Gift },
    { id: 'users', label: `Players (${users.length})`, icon: Users },
    { id: 'updates', label: `Updates (${updates.length})`, icon: Newspaper },
    { id: 'store', label: `Store (${storeItems.length})`, icon: ShoppingBag },
    { id: 'votes', label: `Vote Links (${voteSites.length})`, icon: Link2 }
  ];

  return (
    <div className="min-h-screen bg-[#f6f8f9] text-slatehead">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-[#101017] text-white px-4 py-2.5 text-xs font-bold shadow-xl flex items-center gap-2">
          <Check className="h-4 w-4 text-riftemerald" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Bar */}
      <header className="bg-[#0c0c10] text-white border-b border-white/10 sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/server-icon.png" alt="Crimson Rift" className="h-8 w-8 object-contain" />
            <div>
              <div className="text-sm font-black tracking-wide">CRIMSON RIFT ADMIN</div>
              <div className="text-[11px] text-slate-400">Neon Postgres + Live CMS</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={createRandomCode}
              className="hero-btn-primary rounded-full px-4 py-2 text-xs font-extrabold text-white inline-flex items-center gap-1.5"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Generate Code</span>
            </button>
            <button
              type="button"
              disabled={togglingSnow}
              onClick={toggleWinterParticles}
              className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition inline-flex items-center gap-1.5 disabled:opacity-60 ${
                winterParticles
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
              }`}
              title="Toggle falling snow particles on the website"
            >
              <span>❄</span>
              <span className="hidden sm:inline">{winterParticles ? 'Snow ON' : 'Snow OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition inline-flex items-center gap-1.5 ${
                autoRefresh
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
              }`}
              title={lastSyncedAt ? `Last synced: ${lastSyncedAt}` : 'Toggle live auto-refresh'}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${autoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              <span>{autoRefresh ? 'LIVE 10s' : 'PAUSED'}</span>
            </button>
            <button
              type="button"
              onClick={() => loadDashboard(false)}
              className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white transition"
              title={lastSyncedAt ? `Refresh (Last: ${lastSyncedAt})` : 'Refresh'}
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-white/10 hover:bg-rose-600 px-3 py-2 text-xs font-bold text-white transition inline-flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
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
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Revenue</div>
            <div className="text-2xl font-black text-riftemerald mt-1">৳{stats.revenueBdt || 0}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pending Orders</div>
            <div className="text-2xl font-black text-crimson mt-1">{stats.pendingOrders || 0}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Open Tickets</div>
            <div className="text-2xl font-black text-amber-500 mt-1">{stats.openTickets || 0}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Redeems Today</div>
            <div className="text-2xl font-black text-slatehead mt-1">{stats.claimsToday || 0}</div>
          </div>
          <div className="bg-white rounded-3xl border border-slate-200 p-5 col-span-2 lg:col-span-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Players</div>
            <div className="text-2xl font-black text-sky-600 mt-1">{stats.totalUsers || 0}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  active ? 'bg-[#101017] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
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
                        <span className="font-mono text-xs font-black text-crimson">{o.id}</span>
                        <span className="text-sm font-extrabold text-slatehead">{o.mc_username}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">{o.payment_method}</span>
                        <span className="text-xs font-black text-riftemerald">৳{o.total_bdt} / ${Number(o.total_usd).toFixed(2)}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.sender_number ? `From: ${o.sender_number} • TrxID: ${o.trx_id || '—'}` : 'Manual / Card / PayPal order'}
                      </div>
                      {o.commands?.length > 0 && (
                        <div className="font-mono text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 mt-1">
                          {o.commands.join(' | ')}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                  <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">{c.date_key}</span>
                      <span className="text-sm font-extrabold text-slatehead">{c.mc_username}</span>
                      <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">{c.code_used}</span>
                    </div>
                    <div className="text-xs font-extrabold text-crimson">
                      {c.reward_label} <span className="text-slate-400 font-bold">({c.reward_rarity})</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Players Table */}
        {tab === 'users' && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            {users.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No registered players yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {users.map((u) => (
                  <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(u.mc_username)}/32`}
                        alt={u.mc_username}
                        className="h-8 w-8 rounded-lg border border-slate-200"
                      />
                      <div>
                        <div className="text-sm font-extrabold text-slatehead">{u.mc_username}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteItem('user', u.id, u.mc_username)}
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

        {/* Updates CMS */}
        {tab === 'updates' && (
          <div className="space-y-5">
            <form onSubmit={submitUpdate} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h2 className="text-sm font-black uppercase tracking-wider text-slatehead">{editingUpdateId ? "Edit Update / Changelog" : "Publish New Update / Changelog"}</h2>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={updForm.version}
                  onChange={(e) => setUpdForm({ ...updForm, version: e.target.value })}
                  placeholder="Version (e.g. v1.5)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
                <select
                  value={updForm.tag}
                  onChange={(e) => setUpdForm({ ...updForm, tag: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson bg-white"
                >
                  <option value="Update">Update</option>
                  <option value="Release">Release</option>
                  <option value="Feature">Feature</option>
                  <option value="Event">Event</option>
                  <option value="Fix">Fix</option>
                </select>
                <input
                  type="color"
                  value={updForm.color}
                  onChange={(e) => setUpdForm({ ...updForm, color: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-300 px-2 cursor-pointer"
                  title="Badge Color"
                />
              </div>
              <input
                required
                value={updForm.title}
                onChange={(e) => setUpdForm({ ...updForm, title: e.target.value })}
                placeholder="Update title (e.g. Season 2 BedWars Tournament!)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
              />
              <textarea
                required
                rows={2}
                value={updForm.summary}
                onChange={(e) => setUpdForm({ ...updForm, summary: e.target.value })}
                placeholder="Short summary..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
              />
              <textarea
                rows={3}
                value={updForm.highlights}
                onChange={(e) => setUpdForm({ ...updForm, highlights: e.target.value })}
                placeholder="Highlights (one bullet per line, optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
              />
              <button
                disabled={savingForm}
                type="submit"
                className="hero-btn-primary rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{savingForm ? 'Saving...' : editingUpdateId ? 'Save Changes' : 'Publish Update'}</span>
              </button>
              {editingUpdateId && (
                <button type="button" onClick={() => { setEditingUpdateId(null); setUpdForm({ version: 'v1.5', tag: 'Update', color: '#FF1E42', title: '', summary: '', highlights: '' }); }} className="ml-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
              )}
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              {updates.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">No custom updates yet (default site updates are showing).</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {updates.map((u) => (
                    <div key={u.id} className="p-5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black bg-slate-100 px-2 py-0.5 rounded">{u.version}</span>
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: u.color || '#FF1E42' }}>{u.tag}</span>
                          <span className="text-xs text-slate-400">{u.date_label}</span>
                        </div>
                        <div className="text-sm font-extrabold text-slatehead">{u.title}</div>
                        <div className="text-xs text-slate-600">{u.summary}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            let hl = '';
                            try { const a = JSON.parse(u.highlights_json || '[]'); if (Array.isArray(a)) hl = a.join('\n'); } catch {}
                            setEditingUpdateId(u.id);
                            setUpdForm({ version: u.version || 'v1.5', tag: u.tag || 'Update', color: u.color || '#FF1E42', title: u.title || '', summary: u.summary || '', highlights: hl });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1.5 text-sky-700 inline-flex items-center gap-1 text-[11px] font-bold"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem('update', u.id, u.title)}
                          className="rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-rose-600 inline-flex items-center gap-1 text-[11px] font-bold"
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
          </div>
        )}

        {/* Store Items CMS */}
        {tab === 'store' && (
          <div className="space-y-5">
            <form onSubmit={submitStoreItem} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h2 className="text-sm font-black uppercase tracking-wider text-slatehead">{editingItemId ? "Edit Store Item" : "Add Custom Store Item"}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="Item Name (e.g. Rift Tag)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson sm:col-span-2"
                />
                <input
                  required
                  type="number"
                  min="1"
                  value={itemForm.priceBdt}
                  onChange={(e) => setItemForm({ ...itemForm, priceBdt: e.target.value })}
                  placeholder="Price BDT (৳)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={itemForm.priceUsd}
                  onChange={(e) => setItemForm({ ...itemForm, priceUsd: e.target.value })}
                  placeholder="Price USD ($)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={itemForm.badge}
                  onChange={(e) => setItemForm({ ...itemForm, badge: e.target.value })}
                  placeholder="Badge (optional, e.g. NEW / HOT)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson bg-white"
                >
                  <option value="extra">Extra / Perk</option>
                  <option value="rank">Rank</option>
                  <option value="crate">Crate Keys</option>
                  <option value="tag">Tag / Cosmetic</option>
                </select>
              </div>
              <input
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                placeholder="Short description / perk details"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
              />
              <button
                disabled={savingForm}
                type="submit"
                className="hero-btn-primary rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{savingForm ? 'Saving...' : editingItemId ? 'Save Changes' : 'Add Store Item'}</span>
              </button>
              {editingItemId && (
                <button type="button" onClick={() => { setEditingItemId(null); setItemForm({ name: '', category: 'extra', priceBdt: '', priceUsd: '', badge: '', description: '' }); }} className="ml-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
              )}
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              {storeItems.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">No custom store items yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {storeItems.map((s) => (
                    <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slatehead">{s.name}</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">{s.category}</span>
                          {s.badge && <span className="rounded-full bg-crimson/10 text-crimson px-2 py-0.5 text-[10px] font-black">{s.badge}</span>}
                        </div>
                        <div className="text-xs text-slate-500">
                          ৳{s.price_bdt} / ${Number(s.price_usd || 0).toFixed(2)}
                          {s.description ? ` · ${s.description}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItemId(s.id);
                            setItemForm({ name: s.name || '', category: s.category || 'extra', priceBdt: String(s.price_bdt ?? ''), priceUsd: String(s.price_usd ?? ''), badge: s.badge || '', description: s.description || '' });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1.5 text-sky-700 inline-flex items-center gap-1 text-[11px] font-bold"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem('store_item', s.id, s.name)}
                          className="rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-rose-600 inline-flex items-center gap-1 text-[11px] font-bold"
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
          </div>
        )}

        {/* Vote Links CMS */}
        {tab === 'votes' && (
          <div className="space-y-5">
            <form onSubmit={submitVoteSite} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h2 className="text-sm font-black uppercase tracking-wider text-slatehead">{editingVoteId ? "Edit Vote Link" : "Add Vote Link"}</h2>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={voteForm.name}
                  onChange={(e) => setVoteForm({ ...voteForm, name: e.target.value })}
                  placeholder="Site Name (e.g. Planet Minecraft)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
                <input
                  required
                  type="url"
                  value={voteForm.url}
                  onChange={(e) => setVoteForm({ ...voteForm, url: e.target.value })}
                  placeholder="https://..."
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
                <input
                  value={voteForm.reward}
                  onChange={(e) => setVoteForm({ ...voteForm, reward: e.target.value })}
                  placeholder="Reward (e.g. 1× Lucky Crate Key)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-crimson"
                />
              </div>
              <button
                disabled={savingForm}
                type="submit"
                className="hero-btn-primary rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{savingForm ? 'Saving...' : editingVoteId ? 'Save Changes' : 'Add Vote Link'}</span>
              </button>
              {editingVoteId && (
                <button type="button" onClick={() => { setEditingVoteId(null); setVoteForm({ name: '', url: '', reward: '1× Lucky Crate Key' }); }} className="ml-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
              )}
            </form>

            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              {voteSites.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">No custom vote links yet (default placeholder sites are showing).</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {voteSites.map((v) => (
                    <div key={v.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-extrabold text-slatehead">{v.name}</div>
                        <div className="text-xs text-slate-500 break-all">{v.url} · <span className="font-bold text-riftemerald">{v.reward}</span></div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVoteId(v.id);
                            setVoteForm({ name: v.name || '', url: v.url || '', reward: v.reward || '1× Lucky Crate Key' });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1.5 text-sky-700 inline-flex items-center gap-1 text-[11px] font-bold"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem('vote_site', v.id, v.name)}
                          className="rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-rose-600 inline-flex items-center gap-1 text-[11px] font-bold"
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
          </div>
        )}
      </main>
    </div>
  );
}
