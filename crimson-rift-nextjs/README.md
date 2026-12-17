# Crimson Rift — Next.js App Router (Vercel Ready)

Complete **Next.js 14 + Tailwind CSS + Lucide React** website with built-in server-side API routes for **orders**, **support tickets**, **public config**, and **live Minecraft server status**.

## Quick Start (Local)
```bash
npm install
cp .env.example .env.local
# Fill in your real Discord webhooks and bKash/Nagad/Rocket numbers in .env.local
npm run dev
```
Open `http://localhost:3000`.

## Deploy to Vercel
1. Push this folder to a new GitHub repository.
2. Import the repo at [vercel.com/new](https://vercel.com/new).
3. Add these **Environment Variables** in Vercel:
   - `DISCORD_ORDER_WEBHOOK_URL`
   - `DISCORD_TICKET_WEBHOOK_URL`
   - `BKASH_NUMBER`
   - `NAGAD_NUMBER`
   - `ROCKET_NUMBER`
   - `SERVER_IP` (`crimsonrift.enderman.cloud`)
4. Click **Deploy** — Next.js detects everything automatically!

## API Endpoints Included
- `POST /api/order` — Validates player username, phone/TrxID, computes real totals server-side from `src/lib/catalog.js`, builds `lp user` & `crazycrates` commands, posts to Discord.
- `POST /api/ticket` — Validates support ticket and posts to Discord.
- `GET /api/config` — Returns public payment numbers & server IP.
- `GET /api/status` — Live player count & online status via `api.mcsrvstat.us` (cached 60s).
