'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, LifeBuoy, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const DISCORD_URL = 'https://discord.gg/azYHqp6nha';

const QUICK_PROMPTS = [
  'Server IP & version?',
  'Ranks & prices',
  'How to pay?',
  'Lucky Crate odds',
  'LifeStealZ rules',
  'Talk to Staff'
];

function getBotReply(raw) {
  const q = raw.toLowerCase();

  if (q.includes('staff') || q.includes('human') || q.includes('agent') || q.includes('admin') || q.includes('talk')) {
    return {
      text: 'Switch to the "Message Staff" tab below and your ticket goes straight to our Discord staff channel — or tap the Discord button up top!',
      escalate: true
    };
  }
  if (q.includes('ip') || q.includes('join') || q.includes('version') || q.includes('address')) {
    return {
      text: 'Server IP: crimsonrift.enderman.cloud (Paper 1.21.11, Java 21). Copy it from the hero bar and jump into Survival, LifeStealZ, Valley PvP, or BedWars!'
    };
  }
  if (q.includes('rank') || q.includes('price') || q.includes('ember') || q.includes('crimson') || q.includes('riftlord') || q.includes('drifter')) {
    return {
      text: 'Player Ranks (Lifetime): DRIFTER is Free, EMBER is ৳350 ($2.99, 1.25×), CRIMSON is ৳700 ($5.99, 1.5× — Most Popular), and RIFTLORD is ৳1150 ($9.99, 2.0×).'
    };
  }
  if (q.includes('bkash') || q.includes('nagad') || q.includes('card') || q.includes('visa') || q.includes('paypal') || q.includes('pay') || q.includes('buy') || q.includes('order') || q.includes('checkout')) {
    return {
      text: 'We accept bKash, Nagad, Visa / Mastercard, and PayPal! Add items to your Cart, checkout to get your RIFT-XXXX Order ID, and track status live in /profile.'
    };
  }
  if (q.includes('crate') || q.includes('lucky') || q.includes('key') || q.includes('odd')) {
    return {
      text: 'Lucky Mystery Crate uses virtual keys with 25 rewards at exact 100.0% odds: 72% Common, 18% Uncommon, 6.5% Rare, 2.5% Epic, and 1.0% Mythic (Riftbreaker Blade!).'
    };
  }
  if (q.includes('lifesteal') || q.includes('ban') || q.includes('heart') || q.includes('revive')) {
    return {
      text: 'LifeStealZ uses zero-ban rules: getting eliminated returns you safely to the lobby. Revives start at 3 hearts, with anti-alt kill checks enabled.'
    };
  }
  if (q.includes('bedwars') || q.includes('arena') || q.includes('cathedral')) {
    return {
      text: 'BedWars runs on our custom 4-Team Emerald Cathedral map (139×80×139) with 4 Diamond shrines and lag-free Paper 1.21.11 combat.'
    };
  }
  if (q.includes('redeem') || q.includes('code') || q.includes('daily')) {
    return {
      text: 'Grab a daily random code from our Discord #daily-redeem channel and redeem it on /redeem for Lucky Crate keys or in-game cash!'
    };
  }

  return {
    text: 'I can help with Server IP, Ranks, bKash/Nagad/Visa/PayPal checkout, Daily Redeem, Lucky Crate odds, LifeStealZ, and BedWars. Need a real person? Tap "Message Staff" below.',
    escalate: true
  };
}

export default function LiveSupportWidget() {
  const [open, setOpen] = useState(false);
  const [showBubbleHint, setShowBubbleHint] = useState(true);
  const [mode, setMode] = useState('chat'); // 'chat' | 'staff'
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: 'Hey! Welcome to Crimson Rift Live Support. Ask anything below or escalate directly to our Discord staff.'
    }
  ]);

  // Direct staff ticket form
  const [username, setUsername] = useState('');
  const [contact, setContact] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [ticketResult, setTicketResult] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const endRef = useRef(null);

  useEffect(() => {
    if (open && !authChecked) {
      fetch('/api/auth', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          if (d?.authenticated && d.user) {
            setAuthUser(d.user);
            setUsername(d.user.mc_username);
          }
        })
        .catch(() => {})
        .finally(() => setAuthChecked(true));
    }
  }, [open, authChecked]);

  useEffect(() => {
    if (open && mode === 'chat') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typing, open, mode]);

  const sendQuestion = (text) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((prev) => [...prev, { from: 'user', text: clean }]);
    setInput('');
    setTyping(true);
    const reply = getBotReply(clean);
    setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, { from: 'bot', text: reply.text, escalate: reply.escalate }]);
    }, 360);
  };

  const submitStaffMessage = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setTicketResult(null);
    try {
      const res = await fetch('/api/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          contact: contact.trim(),
          category: orderId.trim() ? 'Payment & Order' : 'General Help',
          orderId: orderId.trim(),
          subject: 'Live Support Widget Message',
          message: message.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTicketResult({ ok: false, text: data.error || 'Could not send message.' });
      } else {
        setTicketResult({ ok: true, id: data.ticketId });
        setMessage('');
        setOrderId('');
      }
    } catch {
      setTicketResult({ ok: false, text: 'Network error. Please try again.' });
    } finally {
      setSending(false);
    }
  };

  const toggleOpen = () => {
    setOpen((v) => !v);
    setShowBubbleHint(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[95] flex flex-col items-end">
      <style>{`
        @keyframes crFloatBubble {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes crPopIn {
          0% { opacity: 0; transform: translateY(14px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes crMsgIn {
          0% { opacity: 0; transform: translateY(6px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .cr-float-bubble { animation: crFloatBubble 3.2s ease-in-out infinite; }
        .cr-pop-in { animation: crPopIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .cr-msg-in { animation: crMsgIn 0.2s ease-out forwards; }
      `}</style>

      {open && (
        <div className="cr-pop-in mb-3 w-[355px] max-w-[calc(100vw-2.25rem)] rounded-3xl bg-[#0D0D14]/95 backdrop-blur-2xl border border-white/15 shadow-[0_28px_70px_-14px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col text-white">
          {/* Header */}
          <div className="relative px-4 py-3.5 border-b border-white/10 flex items-center justify-between overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-8 h-28 w-28 rounded-full bg-[#FF1E42]/35 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-24 rounded-full bg-[#FF6B35]/20 blur-2xl" />

            <div className="relative z-10 flex items-center gap-2.5">
              <div className="relative h-9 w-9 rounded-2xl bg-gradient-to-br from-[#FF1E42] to-[#FF6B35] flex items-center justify-center shadow-lg">
                <Sparkles className="h-4 w-4 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 ring-2 ring-[#0D0D14]" />
                </span>
              </div>
              <div>
                <div className="text-sm font-black tracking-tight leading-tight">Crimson Rift Support</div>
                <div className="text-[11px] text-emerald-300/90 font-semibold">Online • Instant Help</div>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-1">
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Join Discord"
                className="rounded-xl bg-[#5865F2]/20 hover:bg-[#5865F2]/40 border border-[#5865F2]/40 p-1.5 text-[#a5b4fc] hover:text-white transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
                aria-label="Close support chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 bg-black/40 p-1.5 gap-1 text-xs font-extrabold border-b border-white/10">
            <button
              type="button"
              onClick={() => setMode('chat')}
              className={`rounded-xl py-1.5 transition ${
                mode === 'chat'
                  ? 'bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Quick Help
            </button>
            <button
              type="button"
              onClick={() => setMode('staff')}
              className={`rounded-xl py-1.5 transition ${
                mode === 'staff'
                  ? 'bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Message Staff
            </button>
          </div>

          {mode === 'chat' ? (
            <>
              <div className="h-72 overflow-y-auto p-3.5 space-y-2.5 bg-gradient-to-b from-[#0D0D14] to-[#12121B]">
                {messages.map((m, idx) => (
                  <div key={idx} className={`cr-msg-in flex flex-col ${m.from === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.from === 'user'
                          ? 'bg-gradient-to-br from-[#FF1E42] to-[#e0183a] text-white rounded-br-sm shadow-md'
                          : 'bg-white/[0.07] border border-white/10 text-slate-200 rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.escalate && (
                      <button
                        type="button"
                        onClick={() => setMode('staff')}
                        className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FF1E42]/15 border border-[#FF1E42]/35 px-2.5 py-1 text-[10px] font-black text-rose-200 hover:bg-[#FF1E42]/30 transition"
                      >
                        <LifeBuoy className="h-3 w-3" />
                        <span>Message Staff</span>
                      </button>
                    )}
                  </div>
                ))}

                {typing && (
                  <div className="cr-msg-in flex items-start">
                    <div className="rounded-2xl rounded-bl-sm bg-white/[0.07] border border-white/10 px-3.5 py-2.5 inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '120ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce" style={{ animationDelay: '240ms' }} />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Quick Suggestions */}
              <div className="px-3 pt-2 pb-1.5 bg-[#0D0D14] border-t border-white/10 flex gap-1.5 overflow-x-auto">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => (q === 'Talk to Staff' ? setMode('staff') : sendQuestion(q))}
                    className="shrink-0 rounded-full bg-white/[0.07] hover:bg-[#FF1E42]/25 border border-white/10 hover:border-[#FF1E42]/40 px-2.5 py-1 text-[10px] font-bold text-slate-300 hover:text-white transition"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuestion(input);
                }}
                className="p-2.5 bg-[#0D0D14] flex items-center gap-2 border-t border-white/10"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#FF1E42]"
                />
                <button
                  type="submit"
                  className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#FF1E42] to-[#FF6B35] hover:opacity-90 text-white flex items-center justify-center shrink-0 transition shadow-md"
                  aria-label="Send"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </>
          ) : authChecked && !authUser ? (
            <div className="p-6 bg-[#101018] text-center space-y-3">
              <div className="text-sm font-black text-white">Sign In Required</div>
              <p className="text-xs text-slate-400">Please sign in to send a support ticket directly to Discord staff.</p>
              <a
                href="/login"
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white"
              >
                Sign In / Sign Up
              </a>
            </div>
          ) : (
            <form onSubmit={submitStaffMessage} className="p-4 space-y-2.5 bg-[#101018]">
              {ticketResult?.ok ? (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-center space-y-2">
                  <div className="text-sm font-black text-emerald-300">Sent to Discord Staff!</div>
                  <div className="font-mono text-xs font-black text-white">Ticket ID: {ticketResult.id}</div>
                  <p className="text-[11px] text-slate-300">Our team will reply via your Discord tag or email shortly.</p>
                  <button
                    type="button"
                    onClick={() => { setTicketResult(null); setMode('chat'); }}
                    className="rounded-full bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 text-[11px] font-bold transition"
                  >
                    Back to Chat
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-slate-400">Send a direct ticket to our Discord support channel.</p>
                  {ticketResult && !ticketResult.ok && (
                    <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-[11px] font-semibold text-rose-200">
                      {ticketResult.text}
                    </div>
                  )}
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="Minecraft Username"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF1E42]"
                  />
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                    placeholder="Discord Tag or Email"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF1E42]"
                  />
                  <input
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="Order ID (optional, e.g. RIFT-XXXX)"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF1E42]"
                  />
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    rows={3}
                    placeholder="How can staff help you?"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#FF1E42]"
                  />
                  <button
                    disabled={sending}
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] hover:opacity-95 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white disabled:opacity-60 transition shadow-lg"
                  >
                    {sending ? 'Sending...' : 'Send to Staff'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      )}

      {/* Animated Floating Bubble Launcher */}
      <div className="flex items-center gap-2.5">
        {!open && showBubbleHint && (
          <div className="cr-pop-in hidden sm:flex items-center gap-2 rounded-full bg-[#101018]/95 border border-white/15 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-white shadow-xl">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Need help?</span>
            <button
              type="button"
              onClick={() => setShowBubbleHint(false)}
              className="text-slate-400 hover:text-white"
              aria-label="Dismiss hint"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className={`relative ${!open ? 'cr-float-bubble' : ''}`}>
          {!open && (
            <span className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-[#FF1E42] to-[#FF6B35] opacity-40 blur-md animate-pulse" />
          )}
          <button
            type="button"
            onClick={toggleOpen}
            className="relative h-14 px-5 rounded-full bg-gradient-to-br from-[#FF1E42] to-[#FF6B35] hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2.5 shadow-[0_14px_32px_-8px_rgba(255,30,66,0.65)] transition"
            aria-label="Toggle live support"
          >
            {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
            <span className="hidden sm:inline">{open ? 'Close' : 'Live Support'}</span>
            {!open && (
              <span className="absolute top-0.5 right-0.5 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 ring-2 ring-[#0D0D14]" />
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
