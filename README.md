# ✦ Crimson Rift — Official Web Portal & Store

**A complete web platform for the Crimson Rift Minecraft Network.**

A Paper 1.21.11 Minecraft network built for smooth survival, competitive battles, and fair progression.

<p align="center">

**Next.js 14 · Neon PostgreSQL · Tailwind CSS · Vercel**

</p>

---

## 🌐 Overview

Crimson Rift is a complete Minecraft network web platform featuring an official website, player accounts, an online store, daily rewards, live support, and a powerful 7-tab Admin CMS.

The application is built with **Next.js 14 (App Router)** and **Neon PostgreSQL**, and deployed on Vercel.

### 🔗 Official Links

| Platform | Link |
|---|---|
| 🌐 Website | [crimson-rift.vercel.app](https://crimson-rift.vercel.app) |
| 💬 Discord | [Join Our Discord](https://discord.gg/azYHqp6nha) |
| 🎮 Minecraft IP | `crimsonrift.enderman.cloud` |
| ⚙️ Server Software | Paper |
| 📦 Minecraft Version | `1.21.11` |
| ☕ Java Version | `21` |

---

## ✨ Key Features

### 🌐 Player-Facing Website

- Clean Obsidian-Crimson UI design.
- Floating sticky glass navigation bar.
- Five-link navigation:
  - Home
  - Updates
  - Vote
  - Redeem
  - Support
- Live Minecraft avatar head.
- Interactive shopping cart drawer.
- Dedicated Store CTA.
- Responsive website layout.
- SEO and social sharing metadata.
- OpenGraph and Twitter card previews.
- Real-time Minecraft server status and player count.

### 📍 Website Routes

| Route | Description |
|---|---|
| `/home` | Main website homepage |
| `/store` | Minecraft ranks and crate store |
| `/updates` | Server news and changelog |
| `/vote` | Server voting links |
| `/redeem` | Daily reward redemption |
| `/support` | Player support |
| `/orders` | Order information |
| `/login` | Player authentication |
| `/profile` | Player dashboard |
| `/admin` | Admin CMS dashboard |

**Redeem URL Example:**

`/redeem?code=RIFT-XXXX`

---

## 🛒 Store & Checkout System

### Available Ranks

| Rank | Price | Multiplier |
|---|---:|---:|
| DRIFTER | Free | Default |
| EMBER | ৳350 / $2.99 | 1.25× |
| CRIMSON | ৳700 / $5.99 | 1.5× |
| RIFTLORD | ৳1150 / $9.99 | 2.0× |

### 🎁 Lucky Mystery Crate Keys

- Virtual crate key packs.
- Interactive View Odds modal.
- Five reward tiers.
- 25 total rewards.
- Exact 100.0% probability distribution.

### 💳 Payment Methods

- bKash
- Nagad
- Visa / Mastercard
- PayPal

### Additional Store Features

- BDT and USD currency switcher.
- Interactive shopping cart.
- Database-connected custom CMS products.
- Collision-checked `RIFT-XXXX` order IDs.
- Automated Discord order notifications.
- Ready-to-run Minecraft console commands.
- Recent verified buyers section.
- Latest five verified/delivered orders.
- Minecraft avatar heads and purchase information.
- No sensitive payment information exposed publicly.

**Custom Store Sync:** Products created through `/admin → Store` are automatically available in the storefront and checkout system through Neon PostgreSQL.

---

## 👤 Player Accounts & Profile System

A custom, zero-dependency authentication system powered by Neon PostgreSQL and Node.js crypto.

### 🔐 Authentication & Security

- Custom Neon PostgreSQL users table.
- `crypto.scryptSync` salted password hashing.
- HMAC-SHA256 signed sessions.
- HttpOnly session cookies.
- SameSite=Lax protection.
- Secure cookie configuration.
- 30-day session TTL.

### Player Profile — 5 Tabs

1. **Overview** — Player information and account summary.
2. **My Orders** — Purchase history.
3. **Redeems** — Daily reward history.
4. **Tickets** — Support ticket information.
5. **Customize** — Avatar and profile customization.

### Profile Customization

- Own Minecraft skin.
- Preset avatar selection.
- Search any Minecraft username using mc-heads.net.
- Five profile banner themes:
  - Crimson
  - Ember
  - Emerald
  - Gold
  - Violet
- Custom player bio.
- Discord tag.
- Automatic rank badge.
- Total spent summary.

### Server-Side Authentication Protection

Login is required both in the UI and server-side API:

| Protected Action | API |
|---|---|
| Store Checkout | `POST /api/order` |
| Daily Redeem | `POST /api/redeem` |
| Support Tickets | `POST /api/ticket` |
| Live Support — Message Staff | Authenticated |

Unauthorized requests return HTTP `401`.

---

## 🎁 Daily Redeem System

A secure daily reward system with database-backed duplicate-claim protection.

### Features

- Daily reward claiming.
- Minecraft username-based tracking.
- Duplicate claim prevention.
- Neon PostgreSQL claim logging.
- Discord reward notifications.

**Database:** `redeem_claims`

The system prevents multiple claims per Minecraft username per day.

---

## 💬 Live Support Widget

A floating support widget designed with the Obsidian-Crimson visual identity.

### Features

- Animated floating bubble launcher.
- Pulsing aura animation.
- Quick FAQ bot replies.
- Discord invite button.
- Direct staff ticket submission.
- Database-backed support tickets.
- Authentication-protected staff messaging.

---

## 🛠️ Admin CMS — 7 Tabs

A protected administration dashboard for managing the entire web platform.

### Dashboard Sections

| Tab | Functionality |
|---|---|
| Orders | Manage and update customer orders |
| Tickets | Manage player support tickets |
| Redeems | View reward claim records |
| Players | Manage player accounts |
| Updates | Manage server announcements |
| Store | Manage ranks and store products |
| Vote Links | Manage voting websites |

### Admin Features

- HMAC-protected HttpOnly cookie authentication.
- Password show/hide toggle.
- Full CRUD functionality.
- Create, Edit, and Delete records.
- Confirmation dialogs.
- Automatic database seeding.
- Discord order status notifications.

### Discord Order Status Alerts

Changing an order status automatically triggers color-coded Discord webhook embeds.

Supported statuses:

- Verified
- Delivered
- Rejected

### Automatic Database Seeding

When the following tables are empty, default content is automatically seeded:

- `updates`
- `store_items`
- `vote_sites`

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 |
| Architecture | App Router |
| Language | JavaScript |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Database | Neon PostgreSQL |
| Database Driver | `@neondatabase/serverless` |
| Hosting | Vercel |
| Authentication | Node.js Crypto |
| Server Integration | Minecraft Server Status API |
| Notifications | Discord Webhooks |
| Minecraft Avatars | mc-heads.net |

---

## 🗄️ Database Schema

Database tables are automatically created on demand through:

`src/lib/db.js`

| Table | Purpose |
|---|---|
| `users` | Player accounts and profile customization |
| `orders` | Store orders and payment metadata |
| `tickets` | Website and live support tickets |
| `redeem_claims` | Daily reward claim logs |
| `updates` | CMS changelog and announcements |
| `store_items` | Custom CMS store products |
| `vote_sites` | Server voting links |

**Database Provider:** Neon PostgreSQL

---

## 📁 Project Structure

```text
Crimson_Rift/
│
└── crimson-rift-nextjs/
    │
    ├── src/
    │   │
    │   ├── app/
    │   │   ├── layout.js
    │   │   ├── page.js
    │   │   ├── [section]/
    │   │   │   └── page.js
    │   │   │
    │   │   ├── login/
    │   │   │   └── page.js
    │   │   │
    │   │   ├── profile/
    │   │   │   └── page.js
    │   │   │
    │   │   ├── admin/
    │   │   │   └── page.js
    │   │   │
    │   │   └── api/
    │   │       ├── auth/
    │   │       │   └── route.js
    │   │       ├── admin/
    │   │       │   └── route.js
    │   │       ├── content/
    │   │       │   └── route.js
    │   │       ├── order/
    │   │       │   └── route.js
    │   │       ├── redeem/
    │   │       │   └── route.js
    │   │       ├── ticket/
    │   │       │   └── route.js
    │   │       └── status/
    │   │           └── route.js
    │   │
    │   ├── components/
    │   │   ├── CrimsonRiftPortal.jsx
    │   │   ├── PlayerAuthPage.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   └── LiveSupportWidget.jsx
    │   │
    │   └── lib/
    │       ├── catalog.js
    │       └── db.js
    │
    └── package.json
```

---

## ⚙️ Environment Variables

Configure the following environment variables in:

**Vercel → Project Settings → Environment Variables**

For local development, use `.env.local`.

```env
# Database
DATABASE_URL=

# Admin Authentication
ADMIN_PASSWORD=

# Redeem & Session Security
REDEEM_SECRET=
SESSION_SECRET=

# Minecraft Server
SERVER_IP=crimsonrift.enderman.cloud

# Payment Information
BKASH_NUMBER=
NAGAD_NUMBER=

# Discord Webhooks
DISCORD_ORDER_WEBHOOK_URL=
DISCORD_COMPLETED_WEBHOOK_URL=
DISCORD_TICKET_WEBHOOK_URL=
DISCORD_REDEEM_WEBHOOK_URL=
```

### Environment Variable Descriptions

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string (`POSTGRES_URL` is also supported) |
| `ADMIN_PASSWORD` | Password for the Admin CMS |
| `REDEEM_SECRET` | Secret used for Daily Redeem signing and session HMAC |
| `SESSION_SECRET` | Optional override for player authentication cookie signing |
| `SERVER_IP` | Minecraft server address |
| `BKASH_NUMBER` | bKash receiving number |
| `NAGAD_NUMBER` | Nagad receiving number |
| `DISCORD_ORDER_WEBHOOK_URL` | New order notifications |
| `DISCORD_COMPLETED_WEBHOOK_URL` | Order status notifications |
| `DISCORD_TICKET_WEBHOOK_URL` | Support ticket notifications |
| `DISCORD_REDEEM_WEBHOOK_URL` | Daily reward notifications |

> ⚠️ **Security Notice:** Never commit `.env.local`, database connection strings, passwords, session secrets, or real Discord webhook URLs to GitHub.

---

## 🚀 Installation & Local Development

### Requirements

- Node.js
- npm
- Neon PostgreSQL account
- Git

### 1. Clone Repository

```bash
git clone https://github.com/ibrahim4049/Crimson_Rift.git
```

### 2. Navigate to Project

```bash
cd Crimson_Rift/crimson-rift-nextjs
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file and add your environment variables.

```bash
DATABASE_URL=your_neon_database_url
ADMIN_PASSWORD=your_admin_password
REDEEM_SECRET=your_secure_secret
SERVER_IP=crimsonrift.enderman.cloud
```

Add the remaining payment and Discord webhook variables as needed.

### 5. Start Development Server

```bash
npm run dev
```

Open:

`http://localhost:3000`

### 6. Production Build

```bash
npm run build
```

### 7. Start Production Server

```bash
npm start
```

---

## ☁️ Deployment

The web application is designed to run on **Vercel**.

Deployment steps:

1. Import the GitHub repository into Vercel.
2. Configure the project root directory as `crimson-rift-nextjs`.
3. Connect your Neon PostgreSQL database.
4. Add all required environment variables.
5. Deploy the application.
6. Verify the website, API routes, authentication, database, and Discord integrations.

---

## 🎮 Minecraft Server Information

| Property | Value |
|---|---|
| Network | Crimson Rift |
| Software | Paper |
| Minecraft Version | 1.21.11 |
| Java Version | 21 |
| Server IP | `crimsonrift.enderman.cloud` |

---

## 🔒 Security & Privacy

Crimson Rift includes several security-focused features:

- Salted password hashing.
- HMAC-SHA256 session signing.
- HttpOnly authentication cookies.
- Server-side authentication checks.
- Duplicate daily reward prevention.
- Protected administrative operations.
- Private payment metadata.
- Environment-based secret management.

Never expose private credentials or webhook URLs in public repositories.

---

## ❤️ Credits

**Built for the Crimson Rift Minecraft Community.**

Designed and developed to provide a unified experience for Minecraft players, store customers, and server administrators.

<p align="center">

**✦ CRIMSON RIFT**

*Enter the Rift. Forge Your Legacy.*

</p>
