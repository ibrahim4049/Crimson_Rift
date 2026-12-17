export const DEFAULT_SERVER_IP = 'crimsonrift.enderman.cloud';

export const RANKS = [
  {
    id: 'rank_drifter',
    name: 'DRIFTER',
    cat: 'Ranks',
    badge: 'DEFAULT (FREE)',
    color: '#64748b',
    priceUsd: 0.0,
    priceBdt: 0,
    billing: 'Starter',
    featured: false,
    isFree: true,
    perks: [
      'Default [DRIFTER] player rank',
      'Starter Drifter kit included',
      'Full access to Survival, PvP, LifeSteal & BedWars',
      'Auction, trading & Lucky Crate access'
    ]
  },
  {
    id: 'rank_ember',
    name: 'EMBER',
    cat: 'Ranks',
    badge: 'TIER 1 • 1.25×',
    color: '#ff6b35',
    lpGroup: 'ember',
    priceUsd: 2.99,
    priceBdt: 350,
    billing: 'Lifetime',
    featured: false,
    perks: [
      'Ember Orange [EMBER] chat & tab tag',
      '1.25× Mob Money multiplier',
      'Extra home slots',
      'Portable Workbench & custom Hat perk'
    ]
  },
  {
    id: 'rank_crimson',
    name: 'CRIMSON',
    cat: 'Ranks',
    badge: 'POPULAR • 1.5×',
    color: '#e11d48',
    lpGroup: 'crimson',
    priceUsd: 5.99,
    priceBdt: 700,
    billing: 'Lifetime',
    featured: true,
    perks: [
      'Crimson Red [CRIMSON] chat & tab tag',
      '1.5× Mob Money multiplier',
      'All Ember perks + extra home slots',
      'Portable Ender Chest & Feed perk'
    ]
  },
  {
    id: 'rank_riftlord',
    name: 'RIFTLORD',
    cat: 'Ranks',
    badge: 'TOP TIER • 2.0×',
    color: '#d97706',
    lpGroup: 'riftlord',
    priceUsd: 9.99,
    priceBdt: 1150,
    billing: 'Lifetime',
    featured: false,
    perks: [
      'Gold [RIFTLORD] prestige tag',
      '2.0× Mob Money multiplier',
      'All Crimson perks + maximum home slots',
      'Instant Heal & Item Repair perks'
    ]
  }
];

export const CRATE_PACKS = [
  {
    id: 'keys_3',
    name: '3× Lucky Crate Keys',
    cat: 'Crate Keys',
    badge: 'VIRTUAL',
    color: '#ff6b35',
    keyCount: 3,
    priceUsd: 1.99,
    priceBdt: 230,
    billing: 'One-time',
    perks: ['Instant delivery to your account', 'No inventory slot clutter', 'Chance at Mythic Riftbreaker Blade']
  },
  {
    id: 'keys_10',
    name: '10× Lucky Crate Keys',
    cat: 'Crate Keys',
    badge: '20% OFF',
    color: '#e11d48',
    keyCount: 10,
    priceUsd: 4.99,
    priceBdt: 580,
    billing: 'One-time',
    perks: ['Best value key bundle', '10 single-item mystery rewards', '100.0% balanced luck-based odds']
  },
  {
    id: 'keys_25',
    name: '25× Mega Key Bundle',
    cat: 'Crate Keys',
    badge: 'MEGA PACK',
    color: '#7c3aed',
    keyCount: 25,
    priceUsd: 9.99,
    priceBdt: 1150,
    billing: 'One-time',
    perks: ['Highest chance for Epic & Mythic gear', 'Virtual keys never expire', 'Ideal for new season starts']
  }
];

export const ALL_PRODUCTS = [...RANKS, ...CRATE_PACKS];

export const CATALOG_BY_ID = Object.fromEntries(
  ALL_PRODUCTS.filter((p) => !p.isFree).map((p) => [p.id, p])
);

export const UPDATES = [
  {
    id: 'upd_1',
    version: 'v1.4',
    date: 'Dec 2026',
    tag: 'Crates',
    featured: true,
    color: '#7c3aed',
    title: 'Lucky Mystery Crate & Virtual Keys Are Live',
    summary: 'Open 25 balanced rewards with exact 100.0% odds — no physical key clutter in your inventory.',
    highlights: [
      '72% Common, 18% Uncommon, 6.5% Rare, 2.5% Epic, and 1.0% Mythic drop tiers',
      'Virtual keys never expire and stay synced across restarts',
      'Exclusive chase drops including the Riftbreaker Blade'
    ]
  },
  {
    id: 'upd_2',
    version: 'v1.3',
    date: 'Dec 2026',
    tag: 'BedWars',
    featured: false,
    color: '#0284c7',
    title: 'Emerald Cathedral 4-Team Arena Launched',
    summary: 'Jump into fast-paced 4-team BedWars on our custom Cathedral dome map with four Diamond shrines.',
    highlights: [
      'Custom 139×80×139 symmetrical Cathedral arena layout',
      'Balanced Emerald mid-dome control and fast generator pacing',
      'Zero-lag combat tuned for Paper 1.21.11'
    ]
  },
  {
    id: 'upd_3',
    version: 'v1.2',
    date: 'Nov 2026',
    tag: 'LifeStealZ',
    featured: false,
    color: '#e11d48',
    title: 'Zero-Ban LifeStealZ Ruleset Activated',
    summary: 'Eliminated players now return safely to the lobby instead of facing permanent bans, plus anti-alt kill protection.',
    highlights: [
      'Elimination returns players to lobby with a fair revive path',
      'Revive starts cleanly at 3 hearts with withdraw protection',
      'Anti-alt kill checks prevent heart farming'
    ]
  },
  {
    id: 'upd_4',
    version: 'v1.1',
    date: 'Nov 2026',
    tag: 'Market',
    featured: false,
    color: '#d97706',
    title: 'Black Market Rotation Refreshed',
    summary: 'Discover exclusive custom gear including Smuggler Boots, Ember Bow, Aegis of the Rift, and the Riftbreaker Blade.',
    highlights: [
      'Smuggler Boots & Ember Bow (Rare) added to rotation',
      'Emberforged Pickaxe (Epic) tuned for Survival grinders',
      'Aegis of the Rift & Riftbreaker Blade (Mythic) showcase'
    ]
  }
];

export const PAYMENT_METHODS = [
  { id: 'bkash', label: 'bKash', color: '#e2136e', mobile: true },
  { id: 'nagad', label: 'Nagad', color: '#f7941d', mobile: true },
  { id: 'rocket', label: 'Rocket', color: '#8c3494', mobile: true },
  { id: 'card', label: 'Visa / Card', color: '#38bdf8', mobile: false },
  { id: 'paypal', label: 'PayPal', color: '#60a5fa', mobile: false }
];

export const MOBILE_METHODS = new Set(['bkash', 'nagad', 'rocket']);
export const VALID_PAYMENTS = new Set(PAYMENT_METHODS.map((m) => m.id));

export function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export function cleanMultiline(value, maxLen = 1500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isValidMcUsername(name) {
  return /^[a-zA-Z0-9_\.]{3,16}$/.test(name);
}

export function isValidPhone(phone) {
  return /^01[3-9]\d{8}$/.test(phone.replace(/[\s\-+()]/g, '').replace(/^88/, ''));
}

export function generateId(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

export function buildCommands(username, lineItems) {
  const cmds = [];
  for (const item of lineItems) {
    if (item.cat === 'Ranks' && item.lpGroup) {
      cmds.push(`lp user ${username} parent set ${item.lpGroup}`);
    } else if (item.cat === 'Crate Keys' && item.keyCount) {
      cmds.push(`crazycrates give virtual Lucky ${item.keyCount * item.qty} ${username}`);
    }
  }
  return cmds;
}

export async function sendDiscordEmbed(webhookUrl, embed) {
  if (!webhookUrl) return false;
  const resp = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'Crimson Rift Store', embeds: [embed] })
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Discord webhook failed (${resp.status}): ${errText.slice(0, 120)}`);
  }
  return true;
}
