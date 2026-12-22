'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Gift,
  KeyRound,
  Copy,
  Crown,
  Flame,
  LifeBuoy,
  Menu,
  Plus,
  ReceiptText,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Swords,
  Terminal,
  Trash2,
  Trees,
  User,
  Wallet,
  X
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  CRATE_PACKS,
  DEFAULT_SERVER_IP,
  MOBILE_METHODS,
  PAYMENT_METHODS,
  RANKS,
  UPDATES
} from '@/lib/catalog';

const STORAGE_KEY = 'crimson_rift_next_v1';
const ACTIVE_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.id !== 'rocket').map((m) => (m.id === 'card' ? { ...m, label: 'Visa / Mastercard' } : m));

// Replace these URLs with your real server listing links
const VOTE_SITES = [
  {
    id: 'vote_mp',
    name: 'Minecraft-MP',
    cooldown: 'Every 24h',
    reward: 'Daily Vote Reward',
    color: '#e11d48',
    url: 'https://minecraft-mp.com/'
  },
  {
    id: 'vote_topg',
    name: 'TopG',
    cooldown: 'Every 12h',
    reward: 'Daily Vote Reward',
    color: '#ff6b35',
    url: 'https://topg.org/minecraft-servers/'
  },
  {
    id: 'vote_pmc',
    name: 'Planet Minecraft',
    cooldown: 'Every 24h',
    reward: 'Daily Vote Reward',
    color: '#10b981',
    url: 'https://www.planetminecraft.com/servers/'
  },
  {
    id: 'vote_mcs',
    name: 'MinecraftServers.org',
    cooldown: 'Every 24h',
    reward: 'Daily Vote Reward',
    color: '#0284c7',
    url: 'https://minecraftservers.org/'
  }
];

export default function CrimsonRiftPortal({ initialRoute = 'home' }) {
  const [route, setRoute] = useState(initialRoute);
  const [currency, setCurrency] = useState('BDT');
  const [storeCat, setStoreCat] = useState('All');
  const [updateCat, setUpdateCat] = useState('All');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [payMethod, setPayMethod] = useState('bkash');
  const [mcName, setMcName] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [toastMsg, setToastMsg] = useState('');

  // Server config + live status
  const [serverIp, setServerIp] = useState(DEFAULT_SERVER_IP);
  const [paymentNumbers, setPaymentNumbers] = useState({
    bkash: '01XXXXXXXXX',
    nagad: '01XXXXXXXXX'
  });
  const [status, setStatus] = useState({ online: true, players: null, maxPlayers: null, version: '1.21.11' });

  // Ticket form state
  const [tkUser, setTkUser] = useState('');
  const [tkContact, setTkContact] = useState('');
  const [tkCategory, setTkCategory] = useState('Payment & Order');
  const [tkOrderId, setTkOrderId] = useState('');
  const [tkSubject, setTkSubject] = useState('');
  const [tkMessage, setTkMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Vote tracker state
  const [voteUser, setVoteUser] = useState('');
  const [votedToday, setVotedToday] = useState({});

  // Daily redeem state
  const [redeemUser, setRedeemUser] = useState('');
  const [redeemCode, setRedeemCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemResult, setRedeemResult] = useState(null);
  const [claimedMap, setClaimedMap] = useState({});
  const [cmsUpdates, setCmsUpdates] = useState([]);
  const [cmsVoteSites, setCmsVoteSites] = useState([]);
  const [cmsStoreItems, setCmsStoreItems] = useState([]);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [winterParticles, setWinterParticles] = useState(true);
  const [recentBuyers, setRecentBuyers] = useState([]);
  const [crateModalOpen, setCrateModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2800);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.cart)) setCart(d.cart);
        if (Array.isArray(d.orders)) setOrders(d.orders);
        if (Array.isArray(d.tickets)) setTickets(d.tickets);
        if (typeof d.voteUser === 'string') setVoteUser(d.voteUser);
        const today = new Date().toISOString().slice(0, 10);
        if (d.votedDate === today && d.votedToday && typeof d.votedToday === 'object') {
          setVotedToday(d.votedToday);
        }
        if (d.claimedMap && typeof d.claimedMap === 'object') {
          setClaimedMap(d.claimedMap);
        }
      }
    } catch {}

    const syncAuth = () => {
      fetch('/api/auth', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.authenticated && d.user) {
            setAuthUser(d.user);
            setMcName((curr) => curr || d.user.mc_username);
            setRedeemUser((curr) => curr || d.user.mc_username);
            setTkUser((curr) => curr || d.user.mc_username);
          } else {
            setAuthUser(null);
          }
        })
        .catch(() => {})
        .finally(() => setAuthChecked(true));
    };

    const syncContent = () => {
      fetch(`/api/content?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.ok) {
            if (Array.isArray(d.updates)) setCmsUpdates(d.updates);
            if (Array.isArray(d.voteSites)) setCmsVoteSites(d.voteSites);
            if (Array.isArray(d.storeItems)) setCmsStoreItems(d.storeItems);
            if (Array.isArray(d.recentBuyers)) setRecentBuyers(d.recentBuyers);
            if (d.settings && typeof d.settings.winterParticles === 'boolean') setWinterParticles(d.settings.winterParticles);
            setCmsLoaded(true);
          }
        })
        .catch(() => {});
    };

    syncAuth();
    syncContent();

    // Deep-link support for /redeem?code=RIFT-XXXX or legacy /?page=redeem&code=RIFT-XXXX
    try {
      const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      const validPaths = ['home', 'store', 'updates', 'vote', 'redeem', 'support', 'orders'];
      const params = new URLSearchParams(window.location.search);
      const pg = params.get('page');
      const cd = params.get('code');
      if (cd) setRedeemCode(cd.toUpperCase());
      if (validPaths.includes(pathSlug)) {
        setRoute(pathSlug);
      } else if (pg && validPaths.includes(pg)) {
        setRoute(pg);
      } else if (cd) {
        setRoute('redeem');
      }
    } catch {}

    const onPopState = () => {
      const pathSlug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      const validPaths = ['home', 'store', 'updates', 'vote', 'redeem', 'support', 'orders'];
      setRoute(validPaths.includes(pathSlug) ? pathSlug : 'home');
    };
    const onScroll = () => setScrolled(window.scrollY > 90);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', onPopState);
    };

    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          if (d.serverIp) setServerIp(d.serverIp);
          if (d.paymentNumbers) setPaymentNumbers(d.paymentNumbers);
        }
      })
      .catch(() => {});

    const syncStatus = () => {
      fetch('/api/status', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d && typeof d.online === 'boolean') setStatus(d);
        })
        .catch(() => {});
    };
    syncStatus();

    // Real-time smart polling (pauses automatically when tab is hidden)
    const contentTimer = setInterval(() => {
      if (document.visibilityState === 'visible') syncContent();
    }, 15000);
    const statusTimer = setInterval(() => {
      if (document.visibilityState === 'visible') syncStatus();
    }, 20000);
    const authTimer = setInterval(() => {
      if (document.visibilityState === 'visible') syncAuth();
    }, 25000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncContent();
        syncStatus();
        syncAuth();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    // Cross-tab instant Cart / Orders sync via localStorage event
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const d = JSON.parse(e.newValue);
        if (Array.isArray(d.cart)) setCart(d.cart);
        if (Array.isArray(d.orders)) setOrders(d.orders);
        if (Array.isArray(d.tickets)) setTickets(d.tickets);
      } catch {}
    };
    window.addEventListener('storage', onStorage);

    // Cross-tab instant sync with /admin & /profile via BroadcastChannel
    let bc;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('crimson_rift_sync');
        bc.onmessage = (ev) => {
          if (ev?.data?.type === 'CONTENT_UPDATED') syncContent();
          if (ev?.data?.type === 'AUTH_UPDATED') syncAuth();
        };
      }
    } catch {}

    return () => {
      clearInterval(contentTimer);
      clearInterval(statusTimer);
      clearInterval(authTimer);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('storage', onStorage);
      try { bc?.close(); } catch {}
    };
  }, []);

  const snowFlakes = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${((i * 37) % 100)}%`,
        size: `${2.5 + ((i * 7) % 5)}px`,
        duration: `${8 + ((i * 11) % 10)}s`,
        delay: `${-((i * 3) % 14)}s`,
        drift: `${(i % 2 === 0 ? 1 : -1) * (18 + ((i * 13) % 40))}px`,
        opacity: 0.35 + ((i * 9) % 55) / 100
      })),
    []
  );

  // Scroll-reveal animation for page sections
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const els = Array.from(document.querySelectorAll('main section'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    els.forEach((el, idx) => {
      if (idx === 0) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('cr-reveal');
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, [route]);

  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, orders, tickets, voteUser, votedToday, votedDate: today, claimedMap }));
    } catch {}
  }, [cart, orders, tickets, voteUser, votedToday, claimedMap]);

  const formatPrice = (item) =>
    currency === 'BDT' ? `৳${item.priceBdt}` : `$${item.priceUsd.toFixed(2)}`;

  const allProducts = useMemo(() => {
    const builtInIds = new Set(ALL_PRODUCTS.map((p) => p.id));
    const customMapped = cmsStoreItems
      .filter((s) => !builtInIds.has(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        cat: s.category || 'Custom',
        priceBdt: Number(s.priceBdt || 0),
        priceUsd: Number(s.priceUsd || 0),
        badge: s.badge || 'Custom',
        desc: s.description || '',
        isCustom: true
      }));
    return [...ALL_PRODUCTS, ...customMapped];
  }, [cmsStoreItems]);

  const formatTimeAgo = (iso) => {
    if (!iso) return 'Recently';
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  const cartTotals = useMemo(() => {
    let qty = 0;
    let bdt = 0;
    let usd = 0;
    for (const c of cart) {
      const prod = allProducts.find((p) => p.id === c.id);
      if (!prod) continue;
      qty += c.qty;
      bdt += prod.priceBdt * c.qty;
      usd += prod.priceUsd * c.qty;
    }
    return { qty, bdt, usd: Math.round(usd * 100) / 100 };
  }, [cart, allProducts]);

  const copyText = async (text, label = 'Copied!') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
    showToast(label);
  };

  const addToCart = (id) => {
    setLastOrder(null);
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.id === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(25, next[idx].qty + 1) };
        return next;
      }
      return [...prev, { id, qty: 1 }];
    });
    setCartOpen(true);
    showToast('Added to cart');
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const submitOrder = async (e) => {
    e.preventDefault();
    if (!cart.length) return;
    setSubmittingOrder(true);
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: mcName.trim(),
          paymentMethod: payMethod,
          senderNumber: senderNumber.trim(),
          trxId: trxId.trim(),
          currency,
          items: cart
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not place order');
        return;
      }
      const orderRec = {
        id: data.orderId,
        username: mcName.trim(),
        paymentMethod: payMethod.toUpperCase(),
        totalLabel: currency === 'BDT' ? `৳${data.totalBdt}` : `$${data.totalUsd.toFixed(2)}`,
        date: new Date().toLocaleDateString(),
        status: data.webhookSent ? 'Sent to Discord' : 'Saved (Demo)',
        items: cart.map((c) => {
          const p = allProducts.find((x) => x.id === c.id);
          return `${c.qty}× ${p ? p.name : c.id}`;
        })
      };
      setOrders((prev) => [orderRec, ...prev]);
      setLastOrder(orderRec);
      setCart([]);
      setSenderNumber('');
      setTrxId('');
      showToast(`Order ${data.orderId} submitted!`);
    } catch {
      showToast('Network error — please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const submitTicket = async (e) => {
    e.preventDefault();
    setSubmittingTicket(true);
    try {
      const res = await fetch('/api/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: tkUser.trim(),
          contact: tkContact.trim(),
          category: tkCategory,
          orderId: tkOrderId.trim(),
          subject: tkSubject.trim(),
          message: tkMessage.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not submit ticket');
        return;
      }
      const rec = {
        id: data.ticketId,
        category: tkCategory,
        subject: tkSubject.trim(),
        date: new Date().toLocaleDateString(),
        status: data.webhookSent ? 'Sent to Staff' : 'Saved (Demo)'
      };
      setTickets((prev) => [rec, ...prev]);
      setTkSubject('');
      setTkMessage('');
      setTkOrderId('');
      showToast(`Ticket ${data.ticketId} opened!`);
    } catch {
      showToast('Network error — please try again.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const submitRedeem = async (e) => {
    e.preventDefault();
    const user = redeemUser.trim();
    const codeVal = redeemCode.trim().toUpperCase();
    const todayKey = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const claimKey = `${todayKey}:${user.toLowerCase()}`;

    if (claimedMap[claimKey]) {
      setRedeemResult({ ok: false, error: 'You already claimed today’s reward from this browser!' });
      return;
    }

    setRedeeming(true);
    setRedeemResult(null);
    try {
      const res = await fetch('/api/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, code: codeVal })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setRedeemResult({ ok: false, error: data.error || 'Could not redeem code.' });
        showToast(data.error || 'Invalid code');
        return;
      }
      setClaimedMap((prev) => ({ ...prev, [claimKey]: data.reward.label }));
      setRedeemResult({ ok: true, reward: data.reward, date: data.date, username: user });
      showToast(`Won: ${data.reward.label}!`);
    } catch {
      setRedeemResult({ ok: false, error: 'Network error — please try again.' });
    } finally {
      setRedeeming(false);
    }
  };

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'updates', label: 'Updates' },
    { id: 'vote', label: 'Vote' },
    { id: 'redeem', label: 'Redeem' },
    { id: 'support', label: 'Support' }
  ];

  const go = (id) => {
    setRoute(id);
    setMobileOpen(false);
    try {
      const targetUrl = id === 'home' ? '/' : `/${id}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({}, '', targetUrl);
      }
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const headerBar = (
    <header className="relative z-30 mx-auto max-w-6xl px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-3">
      <button type="button" onClick={() => go('home')} className="flex items-center gap-3 shrink-0">
        <img src="/server-icon.png" alt="Crimson Rift" className="w-10 h-10 object-contain drop-shadow-md" />
        <span className="text-white font-black tracking-wide text-sm sm:text-base">CRIMSON RIFT</span>
      </button>

      <nav className="hidden md:flex items-center gap-6 text-[15px] font-semibold">
        {navItems.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => go(n.id)}
            className={`${route === n.id ? 'text-white' : 'text-white/70 hover:text-white'} transition`}
          >
            {n.label}
          </button>
        ))}
      </nav>

      <div className="hidden sm:flex items-center gap-2.5">
        <a
          href={authUser ? '/profile' : '/login'}
          className="rounded-full border border-white/20 bg-white/10 hover:bg-white/20 p-1 text-white/90 transition flex items-center justify-center"
          aria-label={authUser ? `Profile (${authUser.mc_username})` : 'Player Login'}
          title={authUser ? authUser.mc_username : 'Player Login'}
        >
          {authUser ? (
            <img
              src={`https://mc-heads.net/avatar/${encodeURIComponent(authUser.avatar_skin || authUser.mc_username)}/32`}
              alt={authUser.mc_username}
              className="h-6 w-6 rounded-full"
            />
          ) : (
            <span className="p-1"><User className="h-4 w-4" /></span>
          )}
        </a>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative rounded-full bg-white/10 hover:bg-white/20 border border-white/20 p-2 text-white transition"
          aria-label="Open Cart"
        >
          <ShoppingCart className="h-4 w-4" />
          {cartTotals.qty > 0 && (
            <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-goldcta text-darkink text-[10px] font-black flex items-center justify-center">
              {cartTotals.qty}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => go('store')}
          className="store-pill px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white transition"
        >
          Store
        </button>
      </div>

      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        className="md:hidden rounded-xl bg-white/15 border border-white/25 p-2 text-white"
        aria-label="Menu"
      >
        <Menu className="h-5 w-5" />
      </button>
    </header>
  );

  const mobileMenu = mobileOpen && (
    <div className="md:hidden relative z-30 mx-4 mb-3 rounded-2xl bg-[#10111a] shadow-2xl border border-white/10 p-3 grid grid-cols-2 gap-2 text-sm font-bold text-white">
      {navItems.map((n) => (
        <button key={n.id} type="button" onClick={() => go(n.id)} className="rounded-xl bg-white/[0.04] px-3 py-2 text-left">
          {n.label}
        </button>
      ))}
      <button type="button" onClick={() => go('store')} className="rounded-xl bg-crimson/10 text-crimson px-3 py-2 text-left font-black">Store</button>
      <button type="button" onClick={() => go('orders')} className="rounded-xl bg-white/[0.04] px-3 py-2 text-left">Orders</button>
      <a href={authUser ? '/profile' : '/login'} className="rounded-xl bg-white/[0.04] px-3 py-2 text-left">{authUser ? `Profile (${authUser.mc_username})` : 'Login'}</a>
      <button type="button" onClick={() => { setMobileOpen(false); setCartOpen(true); }} className="rounded-xl bg-slatehead text-white px-3 py-2 text-xs font-extrabold">
        Cart ({cartTotals.qty})
      </button>
      <button type="button" onClick={() => setCurrency((c) => (c === 'BDT' ? 'USD' : 'BDT'))} className="rounded-xl bg-white/[0.08] text-white px-3 py-2 text-xs font-extrabold">
        Switch to {currency === 'BDT' ? 'USD' : 'BDT'}
      </button>
    </div>
  );

  const syncedBuiltInProducts = useMemo(() => {
    if (!cmsLoaded || cmsStoreItems.length === 0) return ALL_PRODUCTS;
    const byId = new Map(cmsStoreItems.map((s) => [s.id, s]));
    return ALL_PRODUCTS.map((p) => {
      const override = byId.get(p.id);
      if (!override) return p;
      return {
        ...p,
        name: override.name || p.name,
        priceBdt: Number(override.priceBdt ?? p.priceBdt),
        priceUsd: Number(override.priceUsd ?? p.priceUsd),
        badge: override.badge || p.badge,
        desc: override.description || p.desc
      };
    });
  }, [cmsLoaded, cmsStoreItems]);
  const storeItems = storeCat === 'All' ? syncedBuiltInProducts : syncedBuiltInProducts.filter((p) => p.cat === storeCat);
  const updateTags = ['All', 'Crates', 'BedWars', 'LifeStealZ', 'Market'];
  const liveUpdates = cmsLoaded ? cmsUpdates : UPDATES;
  const liveVoteSites = cmsLoaded ? cmsVoteSites : VOTE_SITES;
  const filteredUpdates = updateCat === 'All' ? liveUpdates : liveUpdates.filter((u) => u.tag === updateCat);

  const RankCard = ({ r }) =>
    r.featured ? (
      <article className="relative overflow-hidden rounded-3xl bg-[#101017] text-white border border-crimson/50 shadow-[0_24px_54px_-20px_rgba(225,29,72,0.5)] p-6 sm:p-7 flex flex-col justify-between transition duration-200 hover:-translate-y-1">
        <div className="pointer-events-none absolute -top-16 -right-14 h-44 w-44 rounded-full bg-crimson/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-14 h-36 w-36 rounded-full bg-ember/20 blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 mb-5">
            <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-200">{r.badge}</span>
            <span className="rounded-full bg-goldcta text-darkink px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow">★ Popular</span>
          </div>
          <h3 className="text-2xl font-black tracking-tight text-white">{r.name}</h3>
          <div className="flex items-baseline gap-1.5 mt-2 pb-5 border-b border-white/10">
            <span className="text-4xl font-black tracking-tight text-white">{formatPrice(r)}</span>
            <span className="text-xs font-semibold text-slate-400">/ {r.billing}</span>
          </div>
          <ul className="space-y-3 text-xs text-slate-200 mt-5">
            {r.perks.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-0.5 h-4 w-4 rounded-full bg-crimson/25 text-goldcta flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className="leading-snug">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => addToCart(r.id)}
          className="relative z-10 mt-7 w-full hero-btn-primary rounded-2xl py-3 text-xs font-extrabold uppercase tracking-wider text-white inline-flex items-center justify-center gap-2"
        >
          <span>Add to Cart</span>
          <ShoppingBag className="h-3.5 w-3.5" />
        </button>
      </article>
    ) : (
      <article className="relative bg-[#10111a] rounded-3xl border border-white/10 shadow-[0_10px_30px_-18px_rgba(15,15,24,0.16)] p-6 sm:p-7 flex flex-col justify-between transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_42px_-20px_rgba(15,15,24,0.24)] hover:border-white/15">
        <div>
          <div className="flex items-center justify-between gap-2 mb-5">
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider" style={{ background: `${r.color}14`, color: r.color }}>
              {r.badge}
            </span>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
          </div>
          <h3 className="text-2xl font-black tracking-tight text-white">{r.name}</h3>
          <div className="flex items-baseline gap-1.5 mt-2 pb-5 border-b border-white/10">
            <span className="text-4xl font-black tracking-tight" style={{ color: r.color }}>{formatPrice(r)}</span>
            <span className="text-xs font-semibold text-slate-400">/ {r.billing}</span>
          </div>
          <ul className="space-y-3 text-xs text-slate-300 mt-5">
            {r.perks.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-0.5 h-4 w-4 rounded-full flex items-center justify-center shrink-0" style={{ background: `${r.color}18`, color: r.color }}>
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className="leading-snug">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        {r.isFree ? (
          <div className="mt-7 w-full rounded-2xl py-3 text-center text-xs font-extrabold uppercase tracking-wider bg-white/[0.08] text-slate-400 border border-white/10/70">
            Included on Join
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(r.id)}
            className="mt-7 w-full rounded-2xl py-3 text-xs font-extrabold uppercase tracking-wider bg-slate-900 hover:bg-crimson text-white transition inline-flex items-center justify-center gap-2"
          >
            <span>Add to Cart</span>
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </article>
    );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Toast */}
      {winterParticles && (
        <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden" aria-hidden="true">
          {snowFlakes.map((f) => (
            <span
              key={f.id}
              className="cr-snowflake"
              style={{
                left: f.left,
                width: f.size,
                height: f.size,
                opacity: f.opacity,
                animationDuration: f.duration,
                animationDelay: f.delay,
                ['--snow-drift']: f.drift
              }}
            />
          ))}
        </div>
      )}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-[90] flex items-center gap-2 rounded-2xl bg-[#101017] px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-goldcta/60">
          <span className="text-goldcta">✦</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Compact Sticky Glass Navbar on Scroll */}
      <div
        className={`fixed top-3 inset-x-0 z-[70] px-4 flex justify-center transition-all duration-200 ${
          scrolled ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="w-full max-w-5xl rounded-full bg-[#0C0C12]/88 backdrop-blur-xl border border-white/15 shadow-[0_14px_40px_-10px_rgba(0,0,0,0.65)] px-3.5 sm:px-5 py-2 flex items-center justify-between gap-3">
          <button type="button" onClick={() => go('home')} className="flex items-center gap-2 shrink-0">
            <img src="/server-icon.png" alt="Crimson Rift" className="w-7 h-7 object-contain" />
            <span className="hidden sm:inline text-xs font-black tracking-[0.12em] text-white">CRIMSON RIFT</span>
          </button>

          <nav className="hidden md:flex items-center gap-5 text-xs font-bold">
            {navItems.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                className={`${route === n.id ? 'text-white' : 'text-slate-400 hover:text-white'} transition`}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyText(serverIp, `Copied ${serverIp}`)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 px-3 py-1.5 text-[11px] font-mono font-bold text-slate-200 transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-riftemerald" />
              <span>Copy IP</span>
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 p-1.5 text-white transition"
              aria-label="Open Cart"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              {cartTotals.qty > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-goldcta text-darkink text-[9px] font-black flex items-center justify-center">
                  {cartTotals.qty}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => go('store')}
              className="store-pill px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white transition"
            >
              Store
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {route === 'home' && (
          <div className="page-enter">
            {/* MODERN HERO */}
            <section className="relative hero-modern text-white overflow-hidden">
              <img src="/hero-citadel.jpg" alt="Crimson Rift Citadel" className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.28] pointer-events-none scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#09090d]/85 via-[#09090d]/55 to-[#09090d]/92 pointer-events-none" />
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none" />
              <div className="cr-orb-drift absolute -top-24 -left-24 h-80 w-80 rounded-full bg-crimson/30 blur-3xl pointer-events-none" />
              <div className="cr-orb-drift absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-ember/25 blur-3xl pointer-events-none" style={{ animationDelay: "-5s" }} />

              {headerBar}
              {mobileMenu}

              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 pb-20 sm:pb-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                  <div className="lg:col-span-7 text-left cr-fade-up">
                    <div className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.07] border border-white/15 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-bold tracking-[0.14em] uppercase text-slate-200 mb-6">
                      <span className="relative flex h-2 w-2">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status.online ? 'bg-riftemerald' : 'bg-amber-400'}`} />
                        <span className={`relative inline-flex rounded-full h-2 w-2 ${status.online ? 'bg-riftemerald' : 'bg-amber-400'}`} />
                      </span>
                      <span>Paper {status.version || '1.21.11'}</span>
                      <span className="h-3 w-px bg-white/20" />
                      <span className="text-goldcta">
                        {status.players !== null ? `${status.players} Playing` : '4 Realms'}
                      </span>
                    </div>

                    <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-black leading-[1.04] tracking-tight mb-5">
                      <span className="text-white block">Forge Your Legacy in</span>
                      <span className="hero-headline-grad block mt-1">Crimson Rift</span>
                    </h1>

                    <p className="text-base sm:text-lg text-slate-300/95 max-w-xl leading-relaxed mb-8">
                      Smooth survival, high-stakes LifeStealZ, custom Valley PvP, and 4-Team BedWars — upgrade ranks or grab Lucky Crate keys with instant local checkout.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mb-7">
                      <button type="button" onClick={() => go('store')} className="hero-btn-primary rounded-full px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-2">
                        <span>Buy Ranks &amp; Keys</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => go('updates')} className="rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 backdrop-blur-md px-6 py-3.5 text-sm font-bold text-white transition inline-flex items-center gap-2">
                        <span>Latest Updates</span>
                      </button>
                      <a href="https://discord.gg/azYHqp6nha" target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#5865F2]/90 hover:bg-[#4752C4] border border-[#5865F2]/60 backdrop-blur-md px-6 py-3.5 text-sm font-extrabold text-white transition inline-flex items-center gap-2">
                        <span>Join Discord</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>

                    <button type="button" onClick={() => copyText(serverIp, `Copied ${serverIp}`)} className="hero-ip-pill group rounded-2xl px-4 py-2.5 inline-flex items-center gap-3 text-left">
                      <span className="h-8 w-8 rounded-xl bg-goldcta/15 border border-goldcta/30 flex items-center justify-center shrink-0">
                        <Terminal className="h-4 w-4 text-goldcta" />
                      </span>
                      <span className="flex flex-col leading-tight pr-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Server Address</span>
                        <span className="font-mono text-sm font-bold text-white tracking-tight">{serverIp}</span>
                      </span>
                      <span className="rounded-lg bg-white/10 group-hover:bg-goldcta group-hover:text-darkink px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-200 transition inline-flex items-center gap-1">
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </span>
                    </button>
                  </div>

                  {/* Quick Network Hub Card (No floating logo) */}
                  <div className="lg:col-span-5 cr-fade-up cr-delay-2">
                    <div className="hero-glass cr-float-slow rounded-3xl p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                        <div>
                          <div className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Quick Network Hub</div>
                          <div className="text-lg font-extrabold text-white mt-0.5">Choose Your Realm</div>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider border ${status.online ? 'bg-riftemerald/15 border-riftemerald/30 text-riftemerald' : 'bg-amber-500/15 border-amber-500/30 text-amber-300'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${status.online ? 'bg-riftemerald' : 'bg-amber-300'}`} />
                          {status.online ? 'Online' : 'Standby'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 py-4">
                        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] p-3 hover:bg-white/[0.08] transition">
                          <div className="h-8 w-8 rounded-xl bg-emerald-500/15 text-riftemerald flex items-center justify-center mb-2"><Trees className="h-4 w-4" /></div>
                          <div className="text-xs font-extrabold text-white">Survival</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Fair economy &amp; builds</div>
                        </div>
                        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] p-3 hover:bg-white/[0.08] transition">
                          <div className="h-8 w-8 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-2"><Swords className="h-4 w-4" /></div>
                          <div className="text-xs font-extrabold text-white">LifeStealZ</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Zero-ban heart battles</div>
                        </div>
                        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] p-3 hover:bg-white/[0.08] transition">
                          <div className="h-8 w-8 rounded-xl bg-amber-500/15 text-goldcta flex items-center justify-center mb-2"><Flame className="h-4 w-4" /></div>
                          <div className="text-xs font-extrabold text-white">Valley PvP</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Custom arena combat</div>
                        </div>
                        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] p-3 hover:bg-white/[0.08] transition">
                          <div className="h-8 w-8 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center mb-2"><Shield className="h-4 w-4" /></div>
                          <div className="text-xs font-extrabold text-white">BedWars</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">4-Team Cathedral map</div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-300">
                          <span className="rounded-md bg-white/[0.07] px-2 py-1">bKash</span>
                          <span className="rounded-md bg-white/[0.07] px-2 py-1">Nagad</span>
                          <span className="rounded-md bg-white/[0.07] px-2 py-1">Visa / Mastercard</span>
                          <span className="rounded-md bg-white/[0.07] px-2 py-1">PayPal</span>
                        </div>
                        <button type="button" onClick={() => go('updates')} className="shrink-0 text-[11px] font-bold text-goldcta hover:text-white transition inline-flex items-center gap-1">
                          <span>v1.4 Notes</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 h-6 bg-[#08080c] rounded-t-[2rem] border-t border-white/10" />
            </section>

            {/* 3-STEP BAR */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 -mt-12 relative z-20 mb-16">
              <div className="bg-[#10111a]/90 backdrop-blur-xl rounded-3xl border border-white/12 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] p-2 sm:p-3 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
                <div className="group flex items-start gap-4 p-4 sm:p-5 rounded-2xl hover:bg-slate-50/80 transition">
                  <div className="h-11 w-11 rounded-2xl bg-rose-50 border border-rose-100 text-crimson flex items-center justify-center shrink-0 group-hover:scale-105 transition"><Crown className="h-5 w-5" /></div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.18em] text-crimson/80">Step 01</div>
                    <div className="text-sm font-extrabold text-white mt-0.5">Choose Rank or Keys</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">Lifetime perks &amp; virtual Lucky Crate key packs.</div>
                  </div>
                </div>
                <div className="group flex items-start gap-4 p-4 sm:p-5 rounded-2xl hover:bg-slate-50/80 transition">
                  <div className="h-11 w-11 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition"><Wallet className="h-5 w-5" /></div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-600/80">Step 02</div>
                    <div className="text-sm font-extrabold text-white mt-0.5">Send via Local Checkout</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">bKash, Nagad, Card, or PayPal support.</div>
                  </div>
                </div>
                <div className="group flex items-start gap-4 p-4 sm:p-5 rounded-2xl hover:bg-slate-50/80 transition">
                  <div className="h-11 w-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-riftemerald flex items-center justify-center shrink-0 group-hover:scale-105 transition"><ShieldCheck className="h-5 w-5" /></div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.18em] text-riftemerald/80">Step 03</div>
                    <div className="text-sm font-extrabold text-white mt-0.5">Fast Discord Review</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">Validated server-side via secure Vercel API routes.</div>
                  </div>
                </div>
              </div>
            </section>

            {/* RANKS */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-2 pb-20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-crimson mb-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Lifetime Perks</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">Player Ranks</h2>
                  <p className="text-sm text-slate-400 mt-1.5 max-w-lg">One-time upgrades unlocking mob money boosts, extra homes, convenience perks, and bonus keys.</p>
                </div>
                <button type="button" onClick={() => go('store')} className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#10111a] border border-white/10 hover:border-crimson/40 px-4 py-2 text-xs font-extrabold text-white hover:text-crimson shadow-sm transition">
                  <span>View all &amp; crate keys</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {RANKS.map((r) => <RankCard key={r.id} r={r} />)}
              </div>
            </section>

            {/* UPDATES PREVIEW */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-crimson mb-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-crimson animate-pulse" />
                    <span>Changelog &amp; News</span>
                  </div>
                  <h2 className="text-3xl font-extrabold text-white">Latest Updates</h2>
                </div>
                <button type="button" onClick={() => go('updates')} className="inline-flex items-center gap-1.5 text-sm font-bold text-white hover:text-crimson transition">
                  <span>View all updates</span>
                  <span>→</span>
                </button>
              </div>

              {liveUpdates.length === 0 ? (
                <div className="rounded-3xl bg-[#10111a] border border-white/10 p-8 text-center text-sm text-slate-400">
                  No updates published yet.
                </div>
              ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <article className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-[#12121A] text-white p-7 sm:p-9 flex flex-col justify-between shadow-xl">
                  <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-crimson/25 blur-3xl" />
                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center gap-2.5 mb-5">
                      <span className="rounded-full bg-goldcta text-darkink px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">Latest</span>
                      <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-white">{liveUpdates[0].version}</span>
                      <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white" style={{ background: liveUpdates[0].color }}>{liveUpdates[0].tag}</span>
                      <span className="text-xs text-slate-400">{liveUpdates[0].date}</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black leading-tight mb-3">{liveUpdates[0].title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">{liveUpdates[0].summary}</p>
                    <ul className="space-y-2 text-xs text-slate-300 mb-7">
                      {liveUpdates[0].highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2"><span className="text-goldcta font-black">✦</span><span>{h}</span></li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative z-10 pt-4 border-t border-white/10">
                    <button type="button" onClick={() => go('updates')} className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-goldcta hover:text-white transition">
                      <span>Read full changelog</span>
                      <span>→</span>
                    </button>
                  </div>
                </article>

                <div className="lg:col-span-5 bg-[#10111a] rounded-3xl border border-white/10 shadow-sm p-6 sm:p-7 flex flex-col justify-between divide-y divide-white/10">
                  {liveUpdates.slice(1).map((u) => (
                    <button key={u.id} type="button" onClick={() => go('updates')} className="group text-left py-4 first:pt-0 last:pb-0 flex flex-col gap-1.5 transition">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: u.color }} />
                          <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: u.color }}>{u.tag}</span>
                          <span className="text-[10px] font-mono font-bold text-slate-400">{u.version}</span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">{u.date}</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-sm sm:text-base font-extrabold text-white group-hover:text-crimson transition leading-snug">{u.title}</h4>
                        <span className="text-slate-300 group-hover:text-crimson group-hover:translate-x-0.5 transition shrink-0">→</span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{u.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
              )}
            </section>

            {/* DARK BENTO CTA + PAYMENTS */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
              <div className="relative overflow-hidden rounded-[2rem] bg-[#101017] text-white p-7 sm:p-10 lg:p-12 shadow-2xl border border-white/10">
                <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-crimson/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-ember/20 blur-3xl" />
                <div className="pointer-events-none absolute inset-0 hero-grid-pattern opacity-60" />
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-goldcta mb-4">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Fast Local Checkout</span>
                    </div>
                    <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">Ready to power up your rank?</h2>
                    <p className="text-sm text-slate-300 mt-3 max-w-md leading-relaxed">
                      Orders are validated on the server and sent straight to our Discord webhook queue for fast verification.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-6">
                      <button type="button" onClick={() => go('store')} className="hero-btn-primary rounded-full px-6 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white inline-flex items-center gap-2">
                        <span>Open Store</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => go('support')} className="rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 px-5 py-3 text-xs sm:text-sm font-bold text-white transition inline-flex items-center gap-2">
                        <LifeBuoy className="h-4 w-4 text-slate-300" />
                        <span>Need Help?</span>
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-6">
                    <div className="rounded-3xl bg-white/[0.04] border border-white/10 p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Accepted Methods</span>
                        <span className="text-[10px] font-bold text-riftemerald bg-riftemerald/10 border border-riftemerald/25 rounded-full px-2.5 py-0.5">BDT &amp; USD</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {ACTIVE_PAYMENT_METHODS.map((m) => (
                          <div key={m.id} className="rounded-2xl bg-white/[0.06] border border-white/10 px-3.5 py-3 flex items-center gap-2.5 hover:bg-white/[0.1] transition">
                            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: m.color }} />
                            <span className="text-xs font-extrabold text-white truncate">{m.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {route === 'store' && (
          <div className="page-enter">
            <section className="hero-modern relative text-white overflow-hidden">
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
              {headerBar}
              {mobileMenu}
              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                <h1 className="text-3xl sm:text-4xl font-black mb-2">Ranks &amp; Store</h1>
                <p className="text-sm text-slate-300">Lifetime ranks and virtual Lucky Crate key packs. Prices shown in {currency}.</p>
              </div>
            </section>

            <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-10">
              <div className="rounded-3xl bg-gradient-to-r from-[#101017] to-[#be123c] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 shadow-xl">
                <img src="/crate-chest.jpg" alt="Lucky Mystery Crate" className="cr-float-slow w-28 h-28 rounded-2xl object-cover shadow-2xl shrink-0 border border-white/25" />
                <div className="flex-1 text-center sm:text-left">
                  <span className="inline-block rounded-full bg-goldcta text-darkink px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider mb-2">Virtual Keys</span>
                  <h2 className="text-2xl font-black">Lucky Mystery Crate Keys</h2>
                  <p className="text-sm text-white/85 mt-1">No inventory slot clutter. Exact 100.0% balanced odds across 25 rewards.</p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCrateModalOpen(true)}
                    className="rounded-full bg-white/10 hover:bg-white/20 border border-white/25 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition"
                  >
                    View Odds
                  </button>
                  <button type="button" onClick={() => addToCart('keys_10')} className="hero-btn-primary rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider">
                    Add 10× Keys
                  </button>
                </div>
              </div>

              {recentBuyers.length > 0 && (
                <div className="rounded-2xl bg-[#10111a] border border-white/10 shadow-sm px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-white">
                      <span className="h-2 w-2 rounded-full bg-riftemerald animate-pulse" />
                      <span>Recent Verified Buyers</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-riftemerald"><span className="h-1.5 w-1.5 rounded-full bg-riftemerald animate-ping" />Live Sync</span>
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {recentBuyers.map((b) => (
                      <div key={b.id} className="cr-card-hover shrink-0 flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
                        <img
                          src={`https://mc-heads.net/avatar/${encodeURIComponent(b.username)}/32`}
                          alt={b.username}
                          className="h-8 w-8 rounded-lg bg-white/10"
                        />
                        <div className="leading-tight">
                          <div className="text-xs font-black text-white">{b.username}</div>
                          <div className="text-[10px] font-bold text-crimson">{b.item}</div>
                          <div className="text-[9px] font-semibold text-slate-400">{formatTimeAgo(b.createdAt)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {['All', 'Ranks', 'Crate Keys'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStoreCat(c)}
                      className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${storeCat === c ? 'bg-crimson text-white shadow-lg shadow-crimson/30' : 'bg-[#10111a] border border-white/10 text-white hover:border-crimson/40'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrency((c) => (c === 'BDT' ? 'USD' : 'BDT'))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#10111a] border border-white/10 hover:border-crimson/40 px-3.5 py-2 text-xs font-extrabold text-white transition shadow-sm"
                  aria-label="Switch currency"
                >
                  <span className="text-crimson">{currency === 'BDT' ? '৳' : '$'}</span>
                  <span>{currency === 'BDT' ? 'BDT' : 'USD'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {storeItems.map((item) => (
                  <RankCard key={item.id} r={item} />
                ))}
              </div>
            </section>
            {cmsStoreItems.length > 0 && (
              <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16">
                <div className="mb-6">
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-crimson">Featured Extras</span>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">Custom Store Items</h2>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cmsStoreItems.map((item) => (
                    <div key={item.id} className="cr-card-hover rounded-3xl bg-[#10111a] border border-white/10 p-6 shadow-sm flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-300">{item.category}</span>
                          {item.badge && <span className="rounded-full bg-crimson/10 text-crimson px-2.5 py-0.5 text-[10px] font-black">{item.badge}</span>}
                        </div>
                        <h3 className="text-lg font-black text-white">{item.name}</h3>
                        {item.description && <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.description}</p>}
                      </div>
                      <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <div className="text-xl font-black text-crimson">
                          {currency === 'BDT' ? `৳${item.priceBdt}` : `$${Number(item.priceUsd || 0).toFixed(2)}`}
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(item.id)}
                          className="rounded-xl bg-[#101017] hover:bg-crimson px-4 py-2 text-xs font-extrabold text-white transition inline-flex items-center gap-1.5"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>Add to Cart</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {route === 'updates' && (
          <div className="page-enter">
            <section className="hero-modern relative text-white overflow-hidden">
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
              {headerBar}
              {mobileMenu}
              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                <h1 className="text-3xl sm:text-4xl font-black mb-2">Changelog &amp; Updates</h1>
                <p className="text-sm text-slate-300">Every release across Survival, LifeStealZ, BedWars, and the Black Market.</p>
              </div>
            </section>

            <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
              <div className="flex flex-wrap gap-2 mb-8">
                {updateTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setUpdateCat(tag)}
                    className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${updateCat === tag ? 'bg-crimson text-white' : 'bg-[#10111a] border border-white/10 text-white hover:border-crimson/40'}`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div className="relative border-l-2 border-white/10 pl-6 sm:pl-8 space-y-8">
                {filteredUpdates.map((u) => (
                  <article key={u.id} className="relative bg-[#10111a] rounded-3xl border border-white/10 p-6 sm:p-7 shadow-sm">
                    <span className="absolute -left-[33px] sm:-left-[41px] top-7 h-4 w-4 rounded-full border-4 border-[#08080c]" style={{ background: u.color }} />
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="rounded-full bg-[#101017] text-white font-mono text-[11px] font-bold px-2.5 py-0.5">{u.version}</span>
                      <span className="rounded-full text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5" style={{ background: u.color }}>{u.tag}</span>
                      <span className="text-xs font-medium text-slate-400">{u.date}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white mb-2">{u.title}</h2>
                    <p className="text-sm text-slate-300 mb-4 leading-relaxed">{u.summary}</p>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {u.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2"><span className="font-black" style={{ color: u.color }}>•</span><span>{h}</span></li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {route === 'vote' && (() => {
          const votedCount = liveVoteSites.filter((s) => votedToday[s.id]).length;
          const pct = Math.round((votedCount / liveVoteSites.length) * 100);
          return (
            <div className="page-enter">
              <section className="hero-modern relative text-white overflow-hidden">
                <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
                {headerBar}
                {mobileMenu}
                <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-goldcta mb-3">
                    <Gift className="h-3.5 w-3.5" />
                    <span>Daily Free Rewards</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-black mb-2">Vote for Crimson Rift</h1>
                  <p className="text-sm text-slate-300 max-w-xl">
                    Support the server on Minecraft listing sites every day to help grow the community and earn in-game vote rewards.
                  </p>
                </div>
              </section>

              <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
                {/* Username + Progress Card */}
                <div className="bg-[#10111a] rounded-3xl border border-white/10 shadow-sm p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-7">
                    <label className="block text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-2">
                      Your Minecraft Username (for easy copy)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        value={voteUser}
                        onChange={(e) => setVoteUser(e.target.value)}
                        placeholder="e.g. ibrahim4049"
                        className="flex-1 rounded-2xl border border-white/15 px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-crimson"
                      />
                      <button
                        type="button"
                        onClick={() => voteUser.trim() ? copyText(voteUser.trim(), `Copied ${voteUser.trim()}`) : showToast('Enter your username first')}
                        className="rounded-2xl bg-[#101017] hover:bg-crimson text-white px-4 py-2.5 text-xs font-extrabold transition inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-5">
                    <div className="flex items-center justify-between text-xs font-black mb-2">
                      <span className="text-white">Today&apos;s Progress</span>
                      <span className="text-crimson">{votedCount} / {liveVoteSites.length} Voted</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #ff1e42 0%, #ff6b35 100%)' }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">Checklist resets automatically every day in your browser.</p>
                  </div>
                </div>

                {/* Vote Site Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {liveVoteSites.map((site, idx) => {
                    const done = Boolean(votedToday[site.id]);
                    return (
                      <article
                        key={site.id}
                        className={`relative bg-[#10111a] rounded-3xl border p-6 flex flex-col justify-between transition duration-200 hover:-translate-y-1 ${
                          done ? 'border-emerald-300 shadow-[0_14px_34px_-18px_rgba(16,185,129,0.35)]' : 'border-white/10 shadow-sm hover:shadow-lg'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-5">
                          <div className="flex items-center gap-3">
                            <span
                              className="h-11 w-11 rounded-2xl text-white font-black text-sm flex items-center justify-center shrink-0"
                              style={{ background: site.color }}
                            >
                              {done ? <CheckCircle2 className="h-5 w-5" /> : `0${idx + 1}`}
                            </span>
                            <div>
                              <h2 className="text-lg font-black text-white">{site.name}</h2>
                              <div className="text-xs text-slate-400 font-medium">{site.cooldown} • {site.reward}</div>
                            </div>
                          </div>
                          {done && (
                            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-riftemerald">
                              Done
                            </span>
                          )}
                        </div>

                        <a
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (voteUser.trim()) copyText(voteUser.trim(), `Copied ${voteUser.trim()} — opening ${site.name}`);
                            else showToast(`Opening ${site.name}`);
                            setVotedToday((prev) => ({ ...prev, [site.id]: true }));
                          }}
                          className={`w-full rounded-2xl py-3 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition ${
                            done
                              ? 'bg-emerald-50 text-riftemerald hover:bg-emerald-100 border border-emerald-200'
                              : 'bg-[#101017] hover:bg-crimson text-white'
                          }`}
                        >
                          <span>{done ? 'Vote Again' : 'Vote Now'}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </article>
                    );
                  })}
                </div>

                {/* Dark Tip Banner */}
                <div className="rounded-3xl bg-[#101017] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.18em] text-goldcta mb-1">Tip</div>
                    <h3 className="text-lg font-black">Want even more rewards?</h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Check out virtual Lucky Crate keys and lifetime player ranks in our store.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => go('store')}
                    className="hero-btn-primary rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white shrink-0 inline-flex items-center gap-2"
                  >
                    <span>Open Store</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            </div>
          );
        })()}

        {route === 'redeem' && (
          <div className="page-enter">
            <section className="hero-modern relative text-white overflow-hidden">
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
              {headerBar}
              {mobileMenu}
              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-goldcta mb-3">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Daily Random Reward</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-black mb-2">Redeem Daily Code</h1>
                <p className="text-sm text-slate-300 max-w-xl">
                  Grab today&apos;s secret code from our Discord announcement and redeem it here to roll a random in-game reward!
                </p>
              </div>
            </section>

            <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Redeem Form */}
              <div className="lg:col-span-7 bg-[#10111a] rounded-3xl border border-white/10 shadow-sm p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="text-xl font-black text-white">Claim Today&apos;s Reward</h2>
                  <p className="text-xs text-slate-400 mt-1">New code drops every day at 12:00 AM (BST). One claim per player per day.</p>
                </div>

                {redeemResult?.ok ? (
                  <div className="rounded-3xl bg-[#101017] text-white p-7 text-center space-y-3 border border-white/10 shadow-xl">
                    <span
                      className="inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white"
                      style={{ background: redeemResult.reward.color }}
                    >
                      {redeemResult.reward.rarity} Drop
                    </span>
                    <div className="text-3xl font-black tracking-tight text-goldcta">{redeemResult.reward.label}</div>
                    <p className="text-xs text-slate-300">
                      Congrats <strong className="text-white">{redeemResult.username}</strong>! Your reward has been sent to our Discord queue for delivery.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRedeemResult(null)}
                      className="mt-2 rounded-full bg-white/10 hover:bg-white/20 px-5 py-2 text-xs font-extrabold text-white transition"
                    >
                      Done
                    </button>
                  </div>
                ) : authChecked && !authUser ? (
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-6 text-center space-y-3">
                      <div className="text-base font-black text-white">Sign In Required</div>
                      <p className="text-xs text-slate-300 leading-relaxed">Please sign in or create your Crimson Rift player account before claiming today&apos;s redeem reward.</p>
                      <a href="/login" className="inline-flex items-center justify-center rounded-full hero-btn-primary px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white">
                        Sign In / Sign Up
                      </a>
                    </div>
                  ) : (
                  <form onSubmit={submitRedeem} className="space-y-4">
                    {redeemResult && !redeemResult.ok && (
                      <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-200 px-4 py-3 text-xs font-bold text-crimson">
                        {redeemResult.error}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-white mb-1">Minecraft Username</label>
                      <input
                        value={redeemUser}
                        onChange={(e) => setRedeemUser(e.target.value)}
                        required
                        placeholder="e.g. ibrahim4049"
                        className="w-full rounded-2xl bg-[#0a0b12] border border-white/15 px-4 py-3 text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-crimson"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-white mb-1">Today&apos;s Redeem Code</label>
                      <input
                        value={redeemCode}
                        onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                        required
                        placeholder="RIFT-XXXX"
                        className="w-full rounded-2xl bg-[#0a0b12] border border-white/15 px-4 py-3 text-sm font-mono font-black tracking-widest uppercase text-white placeholder-slate-500 focus:outline-none focus:border-crimson"
                      />
                    </div>
                    <button
                      disabled={redeeming}
                      type="submit"
                      className="w-full hero-btn-primary rounded-2xl py-3.5 text-sm font-extrabold uppercase tracking-wider text-white disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      <Gift className="h-4 w-4" />
                      <span>{redeeming ? 'Rolling Reward...' : 'Redeem & Roll Reward'}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Random Reward Odds Card */}
              <div className="lg:col-span-5 bg-[#10111a] rounded-3xl border border-white/10 shadow-sm p-6 sm:p-7 space-y-4">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-crimson">Drop Rates</div>
                  <h3 className="text-lg font-black text-white mt-0.5">Possible Rewards</h3>
                </div>
                <div className="space-y-2.5 text-xs">
                  {[
                    { label: '1× Lucky Crate Key', tier: 'Common', pct: '45%', color: '#64748b' },
                    { label: '$500 In-Game Cash', tier: 'Common', pct: '25%', color: '#10b981' },
                    { label: '2× Lucky Crate Keys', tier: 'Uncommon', pct: '15%', color: '#0284c7' },
                    { label: '$1,500 In-Game Cash', tier: 'Uncommon', pct: '8%', color: '#059669' },
                    { label: '3× Lucky Crate Keys', tier: 'Rare', pct: '5%', color: '#ff6b35' },
                    { label: '5× Lucky Crate Keys', tier: 'Epic', pct: '2%', color: '#e11d48' }
                  ].map((r) => (
                    <div key={r.label} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: r.color }} />
                        <div>
                          <div className="font-extrabold text-white">{r.label}</div>
                          <div className="text-[10px] font-semibold text-slate-400">{r.tier}</div>
                        </div>
                      </div>
                      <span className="font-mono font-black text-white">{r.pct}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {route === 'support' && (
          <div className="page-enter">
            <section className="hero-modern relative text-white overflow-hidden">
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
              {headerBar}
              {mobileMenu}
              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                <h1 className="text-3xl sm:text-4xl font-black mb-2">Support Tickets</h1>
                <p className="text-sm text-slate-300">Submit an issue directly to our staff Discord channel.</p>
                <a href="https://discord.gg/azYHqp6nha" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#5865F2] hover:bg-[#4752C4] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition">
                  <span>Join Discord Server</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>

            <section className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {authChecked && !authUser ? (
                <div className="lg:col-span-7 bg-[#10111a] rounded-3xl border border-white/10 p-8 shadow-sm text-center space-y-3 flex flex-col items-center justify-center">
                  <div className="text-xl font-black text-white">Sign In Required</div>
                  <p className="text-sm text-slate-300 max-w-md">Please sign in or create your Crimson Rift player account before opening a support ticket.</p>
                  <a href="/login" className="inline-flex items-center justify-center rounded-full hero-btn-primary px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-white">
                    Sign In / Sign Up
                  </a>
                </div>
              ) : (
              <form onSubmit={submitTicket} className="lg:col-span-7 bg-[#10111a] rounded-3xl border border-white/10 p-6 sm:p-8 shadow-sm space-y-4">
                <h2 className="text-xl font-black text-white">Open a New Ticket</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-white mb-1">Minecraft Username</label>
                    <input value={tkUser} onChange={(e) => setTkUser(e.target.value)} required placeholder="e.g. Steve" className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white mb-1">Discord Tag or Email</label>
                    <input value={tkContact} onChange={(e) => setTkContact(e.target.value)} required placeholder="e.g. player#1234" className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-white mb-1">Category</label>
                    <select value={tkCategory} onChange={(e) => setTkCategory(e.target.value)} className="w-full rounded-xl border border-white/15 px-3.5 py-2.5 text-sm bg-[#0a0b12] text-white focus:outline-none focus:border-crimson">
                      <option>Payment &amp; Order</option>
                      <option>Rank / Keys Missing</option>
                      <option>Bug Report</option>
                      <option>Player Report</option>
                      <option>General Help</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white mb-1">Order ID (optional)</label>
                    <input value={tkOrderId} onChange={(e) => setTkOrderId(e.target.value)} placeholder="RIFT-XXXX" className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-white mb-1">Subject</label>
                  <input value={tkSubject} onChange={(e) => setTkSubject(e.target.value)} required placeholder="Brief summary" className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-white mb-1">Message</label>
                  <textarea value={tkMessage} onChange={(e) => setTkMessage(e.target.value)} required rows={4} placeholder="Describe what happened..." className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                </div>
                <button disabled={submittingTicket} type="submit" className="w-full hero-btn-primary rounded-2xl py-3 text-sm font-extrabold uppercase tracking-wider text-white disabled:opacity-60">
                  {submittingTicket ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </form>
              )}

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[#10111a] rounded-3xl border border-white/10 p-6 shadow-sm">
                  <h3 className="text-lg font-black text-white mb-3">Your Recent Tickets</h3>
                  {tickets.length === 0 ? (
                    <p className="text-xs text-slate-400">No tickets submitted from this browser yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {tickets.map((t) => (
                        <div key={t.id} className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
                          <div className="flex items-center justify-between text-xs font-black">
                            <span className="font-mono text-crimson">{t.id}</span>
                            <span className="text-[10px] rounded-full bg-emerald-50 text-riftemerald px-2 py-0.5">{t.status}</span>
                          </div>
                          <div className="text-sm font-bold text-white mt-1">{t.subject}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{t.category} • {t.date}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {route === 'orders' && (
          <div className="page-enter">
            <section className="hero-modern relative text-white overflow-hidden">
              <div className="absolute inset-0 hero-grid-pattern pointer-events-none opacity-80" />
              {headerBar}
              {mobileMenu}
              <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-12">
                <h1 className="text-3xl sm:text-4xl font-black mb-2">Your Orders</h1>
                <p className="text-sm text-slate-300">Recent store orders submitted from this browser.</p>
              </div>
            </section>

            <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
              {orders.length === 0 ? (
                <div className="bg-[#10111a] rounded-3xl border border-white/10 p-10 text-center">
                  <p className="text-sm text-slate-400 mb-4">No orders yet.</p>
                  <button type="button" onClick={() => go('store')} className="hero-btn-primary rounded-full px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white">
                    Browse Store
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((o) => (
                    <div key={o.id} className="bg-[#10111a] rounded-3xl border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-black text-crimson">{o.id}</span>
                          <span className="rounded-full bg-emerald-50 text-riftemerald text-[10px] font-black px-2.5 py-0.5">{o.status}</span>
                        </div>
                        <div className="text-sm font-bold text-white mt-1">{o.items.join(', ')}</div>
                        <div className="text-xs text-slate-400 mt-0.5">Player: {o.username} • {o.paymentMethod} • {o.date}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-black text-white">{o.totalLabel}</div>
                        <button
                          type="button"
                          onClick={() => { setTkOrderId(o.id); setTkUser(o.username); go('support'); }}
                          className="text-xs font-bold text-crimson hover:underline mt-1"
                        >
                          Need help with this order?
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* MINIMAL STUDIO FOOTER (No owner name) */}
      <footer className="relative mt-auto bg-[#0C0C10] text-slate-400 overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-16 pb-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12">
            <div className="md:col-span-5 space-y-5">
              <div className="flex items-center gap-3">
                <img src="/server-icon.png" alt="Crimson Rift" className="h-10 w-10 object-contain" />
                <span className="text-lg font-black tracking-[0.12em] text-white">CRIMSON RIFT</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                Paper 1.21.11 Minecraft network built for smooth survival, competitive battles, and fair progression.
              </p>
              <button
                type="button"
                onClick={() => copyText(serverIp, `Copied ${serverIp}`)}
                className="inline-flex items-center gap-2 text-xs font-mono text-slate-300 hover:text-white transition"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-riftemerald" />
                <span>{serverIp}</span>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white mb-4">Explore</h4>
                <ul className="space-y-2.5 text-sm">
                  <li><button type="button" onClick={() => go('home')} className="hover:text-white transition">Home</button></li>
                  <li><button type="button" onClick={() => go('store')} className="hover:text-white transition">Store</button></li>
                  <li><button type="button" onClick={() => go('updates')} className="hover:text-white transition">Updates</button></li>
                  <li><button type="button" onClick={() => go('vote')} className="hover:text-white transition">Vote</button></li>
                  <li><button type="button" onClick={() => go('redeem')} className="hover:text-white transition">Daily Redeem</button></li>
                </ul>
              </div>
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white mb-4">Players</h4>
                <ul className="space-y-2.5 text-sm">
                  <li><button type="button" onClick={() => go('support')} className="hover:text-white transition">Support Tickets</button></li>
                  <li><button type="button" onClick={() => go('orders')} className="hover:text-white transition">Order History</button></li>
                  <li><a href="https://discord.gg/azYHqp6nha" target="_blank" rel="noopener noreferrer" className="text-[#7289da] hover:text-white transition inline-flex items-center gap-1">Join Discord <ExternalLink className="h-3 w-3" /></a></li>
                </ul>
              </div>
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white mb-4">Payments</h4>
                <ul className="space-y-2.5 text-sm text-slate-400">
                  <li>bKash &amp; Nagad</li>
                                    <li>Visa / Mastercard &amp; PayPal</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} Crimson Rift Network. Not affiliated with Mojang AB.</span>
            <span>Powered by Next.js &amp; Vercel</span>
          </div>
        </div>
        <div className="select-none pointer-events-none text-center font-black tracking-[0.14em] text-white/[0.03] text-[11vw] leading-none -mb-3">
          CRIMSON RIFT
        </div>
      </footer>

      {/* SLIDE-OVER CART & CHECKOUT DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={() => setCartOpen(false)} />
          <aside className="relative z-10 w-full max-w-md bg-[#10111a] h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-crimson" />
                <span>Your Cart</span>
              </h3>
              <button type="button" onClick={() => setCartOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {lastOrder ? (
                <div className="rounded-3xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 p-6 text-center space-y-3">
                  <div className="text-riftemerald font-black text-lg">Order Submitted!</div>
                  <div className="font-mono text-xl font-black text-white">{lastOrder.id}</div>
                  <p className="text-xs text-slate-300">
                    Your order ({lastOrder.totalLabel}) was processed via <strong>/api/order</strong>. Status: {lastOrder.status}.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setCartOpen(false); setTkOrderId(lastOrder.id); setTkUser(lastOrder.username); go('support'); }}
                    className="rounded-full bg-[#101017] text-white px-5 py-2 text-xs font-extrabold"
                  >
                    Open Support Ticket
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-400">Your cart is empty.</div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((c) => {
                      const prod = allProducts.find((p) => p.id === c.id);
                      if (!prod) return null;
                      return (
                        <div key={c.id} className="rounded-2xl border border-white/10 p-3.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-extrabold text-white">{prod.name}</div>
                            <div className="text-xs font-bold text-crimson">{formatPrice(prod)}</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => updateQty(c.id, -1)} className="h-7 w-7 rounded-lg bg-white/[0.08] font-black text-xs">-</button>
                            <span className="w-6 text-center text-xs font-black">{c.qty}</span>
                            <button type="button" onClick={() => updateQty(c.id, 1)} className="h-7 w-7 rounded-lg bg-white/[0.08] font-black text-xs">+</button>
                            <button type="button" onClick={() => updateQty(c.id, -99)} className="h-7 w-7 rounded-lg text-slate-400 hover:text-crimson flex items-center justify-center"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form id="checkout-form" onSubmit={submitOrder} className="space-y-3 pt-4 border-t border-white/10">
                    <div>
                      <label className="block text-xs font-bold text-white mb-1">Minecraft Username</label>
                      <input value={mcName} onChange={(e) => setMcName(e.target.value)} required placeholder="e.g. ibrahim4049" className="w-full rounded-xl bg-[#0a0b12] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-white mb-1">Payment Method</label>
                      <div className="grid grid-cols-2 gap-2">
                        {ACTIVE_PAYMENT_METHODS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPayMethod(m.id)}
                            className={`rounded-xl py-2 px-2 text-xs font-extrabold border transition ${payMethod === m.id ? 'bg-crimson text-white border-crimson shadow-md shadow-crimson/30' : 'bg-[#10111a] text-white border-white/10 hover:border-crimson/45'}`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {MOBILE_METHODS.has(payMethod) && (
                      <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-200 p-3.5 space-y-2.5">
                        <div className="text-xs text-slate-700">
                          Send Money to <strong className="font-mono text-crimson">{paymentNumbers[payMethod]}</strong> ({payMethod.toUpperCase()} Personal).
                        </div>
                        <input value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} required placeholder="Sender Number (01XXXXXXXXX)" className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs bg-[#0a0b12] text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                        <input value={trxId} onChange={(e) => setTrxId(e.target.value)} required placeholder="Transaction ID (TrxID)" className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs bg-[#0a0b12] text-white placeholder-slate-500 focus:outline-none focus:border-crimson" />
                      </div>
                    )}
                    {payMethod === 'card' && (
                      <div className="rounded-2xl bg-sky-500/15 border border-sky-500/35 text-sky-200 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-sky-900">Visa / Mastercard</span>
                          <span className="rounded-full bg-sky-100 border border-sky-300 px-2 py-0.5 text-[10px] font-bold text-sky-800">${cartTotals.usd.toFixed(2)} USD</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Safe checkout — we never collect raw card numbers here. Place your order to get your <strong>RIFT-XXXX</strong> code, then share it in Discord <strong>#open-ticket</strong> to receive your secure payment link.
                        </p>
                      </div>
                    )}

                    {payMethod === 'paypal' && (
                      <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-indigo-900">PayPal</span>
                          <span className="rounded-full bg-indigo-100 border border-indigo-300 px-2 py-0.5 text-[10px] font-bold text-indigo-800">${cartTotals.usd.toFixed(2)} USD</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Place your order to receive a <strong>RIFT-XXXX</strong> code, then open a ticket in Discord <strong>#open-ticket</strong> with your Order ID &amp; Minecraft username for our PayPal payment details and fast delivery.
                        </p>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && !lastOrder && (
              <div className="border-t border-white/10 bg-white/[0.04] p-5 space-y-3">
                <div className="flex items-center justify-between text-sm font-black text-white">
                  <span>Total</span>
                  <span className="text-crimson">{currency === 'BDT' ? `৳${cartTotals.bdt}` : `$${cartTotals.usd.toFixed(2)}`}</span>
                </div>
                {authChecked && !authUser ? (
                  <a href="/login" className="w-full hero-btn-primary rounded-2xl py-3 text-sm font-extrabold uppercase tracking-wider text-white inline-flex items-center justify-center">
                    Sign In to Place Order
                  </a>
                ) : (
                  <button disabled={submittingOrder} form="checkout-form" type="submit" className="w-full hero-btn-primary rounded-2xl py-3 text-sm font-extrabold uppercase tracking-wider text-white disabled:opacity-60">
                    {submittingOrder ? 'Sending Order...' : 'Place Order'}
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* LUCKY MYSTERY CRATE ODDS MODAL */}
      {crateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setCrateModalOpen(false)} />
          <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[#0E0E14] text-white border border-white/15 shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-goldcta">100.0% Balanced Drop Table</div>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">Lucky Mystery Crate Odds</h3>
                <p className="text-xs text-slate-400 mt-1">Virtual keys — no inventory slot clutter. Exact probabilities across all 5 tiers.</p>
              </div>
              <button
                type="button"
                onClick={() => setCrateModalOpen(false)}
                className="rounded-xl bg-white/10 hover:bg-white/20 p-2 text-white transition"
                aria-label="Close odds modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {[
                {
                  tier: 'Common',
                  total: '45.0%',
                  bar: 'bg-slate-400',
                  badge: 'bg-slate-500/20 text-slate-200 border-slate-500/30',
                  items: ['16× Iron Ingot', '16× Cooked Beef', '32× Coal', '8× Gold Ingot', '1× Experience Bottle Stack (16×)', '$250 In-Game Cash']
                },
                {
                  tier: 'Uncommon',
                  total: '28.0%',
                  bar: 'bg-riftemerald',
                  badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                  items: ['4× Diamond', '16× Lapis Lazuli', '16× Redstone', '2× Golden Apple', '1× Iron Pickaxe (Efficiency III)', '$750 In-Game Cash']
                },
                {
                  tier: 'Rare',
                  total: '16.0%',
                  bar: 'bg-sky-400',
                  badge: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
                  items: ['8× Diamond', '1× Diamond Sword (Sharpness III)', '1× Diamond Pickaxe (Unbreaking III)', '4× Golden Apple', '1× Lucky Crate Key (Reroll)', '$2,000 In-Game Cash']
                },
                {
                  tier: 'Epic',
                  total: '8.0%',
                  bar: 'bg-ember',
                  badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
                  items: ['2× Netherite Scrap', '1× Enchanted Golden Apple', '1× Totem of Undying', '2× Lucky Crate Keys']
                },
                {
                  tier: 'Legendary',
                  total: '3.0%',
                  bar: 'bg-goldcta',
                  badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                  items: ['1× Netherite Ingot', '1× Elytra', '3× Lucky Crate Keys']
                }
              ].map((group) => (
                <div key={group.tier} className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${group.badge}`}>
                      {group.tier}
                    </span>
                    <span className="font-mono text-xs font-black text-white">{group.total}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${group.bar}`} style={{ width: group.total }} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {group.items.map((reward) => (
                      <span key={reward} className="rounded-lg bg-black/40 border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-200">
                        {reward}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
              <div className="text-[11px] font-bold text-slate-400">Total probability: <span className="text-white">45% + 28% + 16% + 8% + 3% = 100.0%</span></div>
              <button
                type="button"
                onClick={() => { setCrateModalOpen(false); addToCart('keys_10'); }}
                className="hero-btn-primary rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white"
              >
                Add 10× Keys
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
