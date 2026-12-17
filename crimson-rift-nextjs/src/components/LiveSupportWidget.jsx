'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LifeBuoy, MessageCircle, Send, Sparkles, X } from 'lucide-react';

const QUICK_PROMPTS = [
  'Server IP & version?',
  'Ranks & prices',
  'How to pay (bKash/Nagad)?',
  'Lucky Crate odds',
  'LifeStealZ rules',
  'Talk to Staff'
];

function getBotReply(raw) {
  const q = raw.toLowerCase();

  if (q.includes('staff') || q.includes('human') || q.includes('agent') || q.includes('admin') || q.includes('talk')) {
    return {
      text: 'Sure! Switch to the "Message Staff" button below and your message will go straight to our Discord support channel.',
      escalate: true
    };
  }
  if (q.includes('ip') || q.includes('join') || q.includes('version') || q.includes('address')) {
    return {
      text: 'Server IP: crimsonrift.enderman.cloud (Paper 1.21.11, Java 21). Copy it from the hero bar and join Survival, LifeStealZ, Valley PvP, or BedWars!'
    };
  }
  if (q.includes('rank') || q.includes('price') || q.includes('ember') || q.includes('crimson') || q.includes('riftlord') || q.includes('drifter')) {
    return {
      text: 'Player Ranks (Lifetime): DRIFTER is Free, EMBER is ৳350 ($2.99, 1.25× mob money), CRIMSON is ৳700 ($5.99, 1.5× mob money — Most Popular), and RIFTLORD is ৳1150 ($9.99, 2.0× mob money).'
    };
  }
  if (q.includes('bkash') || q.includes('nagad') || q.includes('rocket') || q.includes('pay') || q.includes('buy') || q.includes('order') || q.includes('checkout')) {
    return {
      text: 'Add your rank or crate keys to Cart, select bKash, Nagad, or Rocket, send money to the displayed personal number, then enter your Sender Number + TrxID. Your order goes straight to our Discord staff queue for verification.'
    };
  }
  if (q.includes('crate') || q.includes('lucky') || q.includes('key') || q.includes('odd')) {
    return {
      text: 'Lucky Mystery Crate uses virtual keys (no inventory clutter) with 25 rewards at exact 100.0% odds: 72% Common, 18% Uncommon, 6.5% Rare, 2.5% Epic, and 1.0% Mythic (including the Riftbreaker Blade!).'
    };
  }
  if (q.includes('lifesteal') || q.includes('ban') || q.includes('heart') || q.includes('revive')) {
    return {
      text: 'LifeStealZ uses zero-ban rules: getting eliminated returns you safely to the lobby (no permanent ban). Revives start at 3 hearts, withdraw protection is on, and anti-alt kill checks stop heart farming.'
    };
  }
  if (q.includes('bedwars') || q.includes('arena') || q.includes('cathedral')) {
    return {
      text: 'BedWars runs on our custom 4-Team Emerald Cathedral map (139×80×139) with 4 Diamond shrines and fast, lag-free Paper 1.21.11 combat.'
    };
  }
  if (q.includes('market') || q.includes('blade') || q.includes('gear') || q.includes('aegis')) {
    return {
      text: 'The Black Market rotates exclusive gear like Smuggler Boots (Rare), Ember Bow (Rare), Emberforged Pickaxe (Epic), Aegis of the Rift (Mythic), and Riftbreaker Blade (Mythic).'
    };
  }

  return {
    text: 'I can help with Server IP, Ranks, bKash/Nagad/Rocket checkout, Lucky Crate odds, LifeStealZ rules, and BedWars. For account or payment issues, click "Message Staff" below to open a live Discord ticket.',
    escalate: true
  };
}

export default function LiveSupportWidget() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('chat'); // 'chat' | 'staff'
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: 'Hey! Welcome to Crimson Rift Live Support. Ask anything below or message our Discord staff directly.'
    }
  ]);

  // Direct staff ticket form
  const [username, setUsername] = useState('');
  const [contact, setContact] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [ticketResult, setTicketResult] = useState(null);

  const endRef = useRef(null);

  useEffect(() => {
    if (open && mode === 'chat') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, mode]);

  const sendQuestion = (text) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = getBotReply(clean);
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: clean },
      { from: 'bot', text: reply.text, escalate: reply.escalate }
    ]);
    setInput('');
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

  return (
    <div className="fixed bottom-5 right-5 z-[95] flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[340px] max-w-[calc(100vw-2.5rem)] rounded-3xl bg-white border border-slate-200 shadow-[0_24px_60px_-16px_rgba(12,12,18,0.45)] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="relative bg-[#0C0C12] text-white px-4 py-3.5 flex items-center justify-between overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-crimson/35 blur-2xl" />
            <div className="relative z-10 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-crimson to-ember flex items-center justify-center shadow">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-black leading-tight">Crimson Rift Support</div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-riftemerald" />
                  <span>Instant Help &amp; Staff Escalation</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="relative z-10 rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
              aria-label="Close support chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 bg-slate-100 p-1 text-xs font-extrabold border-b border-slate-200">
            <button
              type="button"
              onClick={() => setMode('chat')}
              className={`rounded-xl py-1.5 transition ${mode === 'chat' ? 'bg-white text-slatehead shadow-sm' : 'text-slate-500 hover:text-slatehead'}`}
            >
              Quick Help
            </button>
            <button
              type="button"
              onClick={() => setMode('staff')}
              className={`rounded-xl py-1.5 transition ${mode === 'staff' ? 'bg-white text-crimson shadow-sm' : 'text-slate-500 hover:text-slatehead'}`}
            >
              Message Staff
            </button>
          </div>

          {mode === 'chat' ? (
            <>
              <div className="h-72 overflow-y-auto p-3.5 space-y-2.5 bg-[#f6f8f9]">
                {messages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.from === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                        m.from === 'user'
                          ? 'bg-[#101017] text-white rounded-br-sm'
                          : 'bg-white border border-slate-200 text-slatehead rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.escalate && (
                      <button
                        type="button"
                        onClick={() => setMode('staff')}
                        className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[10px] font-black text-crimson hover:bg-rose-100 transition"
                      >
                        <LifeBuoy className="h-3 w-3" />
                        <span>Message Staff</span>
                      </button>
                    )}
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              {/* Quick Suggestions */}
              <div className="px-3 pt-2 pb-1 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => (q === 'Talk to Staff' ? setMode('staff') : sendQuestion(q))}
                    className="shrink-0 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-crimson px-2.5 py-1 text-[10px] font-bold text-slate-600 transition"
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
                className="p-2.5 bg-white flex items-center gap-2 border-t border-slate-100"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:outline-none focus:border-crimson"
                />
                <button
                  type="submit"
                  className="h-9 w-9 rounded-xl bg-crimson hover:bg-ember text-white flex items-center justify-center shrink-0 transition"
                  aria-label="Send"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={submitStaffMessage} className="p-4 space-y-2.5 bg-white">
              {ticketResult?.ok ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-2">
                  <div className="text-sm font-black text-riftemerald">Sent to Discord Staff!</div>
                  <div className="font-mono text-xs font-black text-slatehead">Ticket ID: {ticketResult.id}</div>
                  <p className="text-[11px] text-slate-600">Our team will reply via your Discord tag or email shortly.</p>
                  <button
                    type="button"
                    onClick={() => { setTicketResult(null); setMode('chat'); }}
                    className="rounded-full bg-[#101017] text-white px-4 py-1.5 text-[11px] font-bold"
                  >
                    Back to Chat
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-slate-500">Send a direct ticket to our Discord support channel.</p>
                  {ticketResult && !ticketResult.ok && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-semibold text-crimson">
                      {ticketResult.text}
                    </div>
                  )}
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="Minecraft Username"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-crimson"
                  />
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                    placeholder="Discord Tag or Email"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-crimson"
                  />
                  <input
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="Order ID (optional, e.g. CR-XXXXXX)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-crimson"
                  />
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    rows={3}
                    placeholder="How can staff help you?"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-crimson"
                  />
                  <button
                    disabled={sending}
                    type="submit"
                    className="w-full hero-btn-primary rounded-xl py-2.5 text-xs font-extrabold uppercase tracking-wider text-white disabled:opacity-60"
                  >
                    {sending ? 'Sending...' : 'Send to Staff'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="hero-btn-primary h-14 px-5 rounded-full text-white font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2.5 shadow-2xl"
        aria-label="Toggle live support"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? 'Close' : 'Live Support'}</span>
      </button>
    </div>
  );
}
