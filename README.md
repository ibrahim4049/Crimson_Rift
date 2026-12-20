<div align="center">✦ Crimson Rift — Official Web Portal & StorePaper 1.21.11 Minecraft network built for smooth survival, competitive battles, and fair progression.

Next.js
Neon Postgres
PaperServer IP: crimsonrift.enderman.cloud  |  Version: 1.21.11 (Java 21)</div>OverviewThis repository powers the official web platform, store, daily reward system, player profile portal, live support widget, and 7-tab Admin CMS for the Crimson Rift Minecraft network. The application lives inside the crimson-rift-nextjs/ subfolder and is deployed on Vercel with Neon Postgres.Key Features🌐 Player-Facing WebsiteClean Obsidian-Crimson UI: 5-link top navigation (Home, Updates, Vote, Redeem, Support), floating sticky glass navbar on scroll, live Minecraft avatar head, cart drawer, and dedicated Store CTA.Clean Routes: /home, /store, /updates, /vote, /redeem (supports ?code=RIFT-XXXX), /support, /orders, /login, /profile, and /admin.Live Server Status: Real-time online status, player count, and version via /api/status.SEO & Social Share Previews: OpenGraph & Twitter card metadata configured in src/app/layout.js.🛒 Store & Local/Global CheckoutRanks & Virtual Keys:DRIFTER — Free (Default)EMBER — ৳350 / $2.99 (1.25×)CRIMSON — ৳700 / $5.99 (1.5×)RIFTLORD — ৳1150 / $9.99 (2.0×)Virtual Lucky Mystery Crate key packs with an interactive View Odds modal (5 tiers, 25 rewards, exact 100.0% probability).Currency Switcher: Toggle between ৳ BDT and $ USD directly inside the Store filter bar.Payment Methods: bKash, Nagad, Visa / Mastercard, and PayPal.Collision-Checked Order IDs: Generates clean RIFT-XXXX order codes and sends automated Discord webhook embeds with ready-to-run console commands.Custom CMS Store Sync: Items created inside /admin → Store work directly with Add to Cart & Checkout via Neon Postgres lookup in /api/order.Recent Verified Buyers Strip: Displays the latest 5 verified/delivered orders (Minecraft avatar head, username, item, and time ago — no sensitive payment data exposed).👤 Player Accounts & /profileZero-Dependency Auth: Custom Neon Postgres users table with Node crypto.scryptSync salted password hashing and HMAC-SHA256 HttpOnly; SameSite=Lax; Secure session cookie (cr_user_session, 30-day TTL).Customizable Profile (5 Tabs): Overview, My Orders, Redeems, Tickets, and Customize Avatar & Profile.Live Minecraft Avatar Picker (own skin, presets, or any username via mc-heads.net).5 banner themes (crimson, ember, emerald, gold, violet), bio, and Discord tag.Auto-detected rank badge and total spent summary.Auth-Protected Actions: Login is required both in the UI and server-side (401) for:Store Checkout (POST /api/order)Daily Redeem claims (POST /api/redeem)Support Tickets (POST /api/ticket)Live Support widget Message Staff tab🎁 Daily Redeem & 💬 Live SupportCheat-Proof Daily Redeem: Blocks duplicate claims per Minecraft username per day via Neon Postgres redeem_claims and logs rewards to Discord.Live Support Widget: Dark obsidian-crimson floating bubble launcher with animated pulsing aura, quick FAQ bot replies, Discord invite button, and direct staff ticket submission.🛠️ 7-Tab Admin CMS (/admin)Protected by HMAC-signed HttpOnly cookie auth with password show/hide toggle.Tabs: Orders · Tickets · Redeems · Players · Updates · Store · Vote LinksFull CRUD: Create, Edit, and Delete records with confirmation dialogs.Auto-Seeding: Automatically seeds empty updates, store_items, and vote_sites tables with default content on first load.Discord Order Status Alerts: Changing an order status to verified, delivered, or rejected automatically sends color-coded embeds to Discord.Tech StackLayerTechnologyFrameworkNext.js 14 (App Router)StylingTailwind CSS, Lucide ReactDatabaseNeon Postgres (@neondatabase/serverless)HostingVercelIntegrationsDiscord Webhooks, mc-heads.net Avatars, Server Status APIDatabase Schema (Neon Postgres)Tables are auto-created on demand by src/lib/db.js:users — Player accounts, avatar_skin, bio, discord_tag, banner_themeorders — Store orders (RIFT-XXXX), payment metadata, status, items JSONtickets — Website & live support ticketsredeem_claims — Daily redeem claim logs (anti-duplicate)updates — CMS changelog postsstore_items — CMS custom store products (synced with checkout)vote_sites — CMS vote site linksProject StructureCrimson_Rift/
└── crimson-rift-nextjs/
    └── src/
        ├── app/
        │   ├── layout.js                # Root layout + OpenGraph/Twitter metadata
        │   ├── page.js                  # Main portal entry
        │   ├── [section]/page.js        # Clean routes (/store, /vote, /redeem, etc.)
        │   ├── login/page.js            # Player sign in / sign up
        │   ├── profile/page.js          # Player profile & avatar picker
        │   ├── admin/page.js            # 7-tab Admin CMS dashboard
        │   └── api/
        │       ├── auth/route.js        # Player auth & profile PATCH
        │       ├── admin/route.js       # Admin CMS CRUD & Discord status alerts
        │       ├── content/route.js     # Public CMS + recent verified buyers feed
        │       ├── order/route.js       # Checkout (catalog + DB store_items)
        │       ├── redeem/route.js      # Cheat-proof Daily Redeem
        │       ├── ticket/route.js      # Support ticket submission
        │       └── status/route.js      # Live Minecraft server status
        ├── components/
        │   ├── CrimsonRiftPortal.jsx    # Core portal UI, store, crate odds modal
        │   ├── PlayerAuthPage.jsx       # Login & 5-tab Profile UI
        │   ├── AdminDashboard.jsx       # 7-tab Admin CMS UI
        │   └── LiveSupportWidget.jsx    # Floating live support chat & ticket widget
        └── lib/
            ├── catalog.js               # Default products, ranks & helpers
            └── db.js                    # Neon Postgres connection & table migrations
Environment VariablesConfigure these in Vercel → Project Settings → Environment Variables (or .env.local for local development):VariableDescriptionDATABASE_URLNeon Postgres connection string (POSTGRES_URL also supported)ADMIN_PASSWORDPassword for /admin dashboard loginREDEEM_SECRETSecret used for Daily Redeem signing & session HMACSESSION_SECRETOptional override for player auth cookie signingSERVER_IPMinecraft server address (crimsonrift.enderman.cloud)BKASH_NUMBERbKash receiving number displayed at checkoutNAGAD_NUMBERNagad receiving number displayed at checkoutDISCORD_ORDER_WEBHOOK_URLWebhook URL for new order embedsDISCORD_COMPLETED_WEBHOOK_URLOptional webhook URL for verified/delivered/rejected order alertsDISCORD_TICKET_WEBHOOK_URLWebhook URL for website support ticketsDISCORD_REDEEM_WEBHOOK_URLWebhook URL for Daily Redeem claim logsNever commit .env.local, real webhook URLs, or passwords to GitHub.Local Developmentcd crimson-rift-nextjs
npm install
npm run dev
Open http://localhost:3000 in your browser.For production builds:npm run build
npm start
LinksWebsite: crimson-rift.vercel.appDiscord: discord.gg/azYHqp6nhaMinecraft IP: crimsonrift.enderman.cloud (Paper 1.21.11)<div align="center">
Built for the <strong>Crimson Rift</strong> Minecraft community.
</div>
