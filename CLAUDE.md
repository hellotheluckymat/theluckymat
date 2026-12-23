# The Lucky Mat website

Custom site, bookings, ticketing, payments and enquiries for The Lucky Mat (mobile mat Pilates, Melbourne). Built with Claude Code, shipped through GitHub and Vercel. Live at https://theluckymat.com (bought 4 Dec 2026; theluckymat.vercel.app still works). Stripe return URLs use the request host, so nothing else hard-codes the domain.

## Stack

- Next.js 16 (App Router, TypeScript), plain CSS with CSS modules. No Tailwind.
- Planned: Neon Postgres + Drizzle, Stripe Payment Element + Invoicing + webhooks, Resend email, Auth.js magic link, Vercel Blob.

## Brand rules (non-negotiable)

- Tokens live in `src/app/globals.css` `:root`, copied from the brand system (`brand/system/lucky-brand.css` in the project files). Never hard-code hex outside `:root` or `src/lib/brand.ts`.
- Lead colour is heritage red `#A21F2B`. No black anywhere. Chocolate `#3B2116` is the darkest colour.
- Fonts: DM Serif Display, Instrument Serif, Archivo (variable width), DM Mono. Nothing else on the site.
- Square corners, no shadows, gradients, glows, emoji or stock icons.
- Copy: collective "we", Australian spelling, no em dashes, no full stop or exclamation mark after headlines. Banned words include elevate, unlock, seamless, curated, journey, bespoke, vibrant.
- Never use the old business name.

## Prices and dates

- Prices are in `src/lib/offers.ts` and `src/lib/park.ts` (locked 4 Nov 2026). Not GST registered, so never show "+ GST".
- Park: Sundays 8am from Sun 6 Dec 2026, $25 or $35 for two, 20 mats. No classes 20 Dec to 3 Jan, back Sun 10 Jan. Rain cancellations come back as credit.
- Thu 31 Dec "Sweat out the year" event: tickets on sale by Thu 3 Dec. Time, place and price still to come.

## Build slices

| Ship by | Slice |
|---|---|
| Fri 13 Nov | Ground: domain, repo, Vercel, Stripe, Neon, Resend |
| Sun 15 Nov | Launch link: home, /park booking and checkout, real-payment test before the Mon 16 Nov 7am post |
| Fri 20 Nov | Events: hens, corporate, brands, private, deposits, invoices, enquiry form |
| Fri 27 Nov | Ops: admin, rain cancel with credit, My Lucky Mat |
| Thu 3 Dec | Tickets for 31 Dec |
| Mon 7 Dec | Vouchers, credits, teacher PDF downloads |
| Sat 2 Jan | Sundays back from 10 Jan, waitlist |

## Park bookings (slice 1)

- Flow: `/park` → `/park/book/[date]` form → server action holds the mats (pending row) → Stripe Checkout (30 min expiry) → `/park/booked` (also checks Stripe directly) or `/park/cancelled` (frees the hold).
- `src/lib/bookings.ts`: capacity is paid rows plus pending rows under 35 min old, capped at 20, with a per-date advisory lock so two buyers can't take the last mat.
- Schema is created on first query by `ready()` in `src/lib/db.ts` (no migration tool yet).
- Webhook: `POST /api/stripe/webhook` for `checkout.session.completed`, `.expired`, `.async_payment_succeeded`, `.async_payment_failed`.
- Booking links only show when `DATABASE_URL` and `STRIPE_SECRET_KEY` are both set.

## NYE "Sweat out the year" (Thu 31 Dec)

- `/nye`: waitlist now (table `nye_waitlist`), tickets later (table `nye_tickets`, same hold + advisory lock pattern as park). Details, capacity, code terms and the Victorian recreational warning live in `src/lib/nye.ts`.
- Tickets drop Mon 7 Dec: 9am waitlist only (checkout checks the email is on `nye_waitlist`), 5pm everyone. They also need `priceDollars` set and `RECREATIONAL_WARNING` filled in word for word from Consumer Affairs Victoria. `NYE_TICKETS_PAUSED=1` in Vercel stops sales. Otherwise the page is the waitlist.
- 50% code is a Stripe promotion code (made in the Stripe dashboard). Typed on our form or on Stripe's page; `/nye?code=XXX` prefills it. Park checkout doesn't accept codes.
- `/admin/email` sends the waitlist the FRIENDSOFLUCKY code email via Resend (`src/lib/waitlist-email.ts`): test first, then type SEND. `nye_code_emails` makes it once per address; `/unsubscribe` (HMAC link) fills `email_optout`. Bulk send needs `WAITLIST_FROM` on a Resend-verified domain.
- `/admin/reminder` sends the "tickets are on sale, code still works" reminder (`src/lib/nye-reminder.ts`) to waitlist emails with no paid ticket (matched on lower(trim(email))), skipping opt-outs; `nye_reminder_emails` makes it once per address.
- Booking confirmation email (`src/lib/nye-confirm.ts`) goes out from `settleNyeSession` the moment an order is paid (webhook or /nye/booked), once per order via `nye_tickets.confirm_sent_at`. Reply-to is `REPORT_EMAIL`. `/admin/confirmations` sends a test and catches up paid orders that have none.
- Safety net if the webhook misses: `catchMissedPayments()` (`src/lib/nye-settle.ts`) asks Stripe about every pending NYE order with a session, settles paid ones (which emails them) and cancels expired ones. Runs in the daily cron and from the "Check Stripe now" button on `/admin/confirmations`.
- `/admin` lists waitlist and tickets, with CSVs at `/admin/nye-waitlist.csv` and `/admin/nye-tickets.csv`.
- `/nye/terms` ticket terms (refund or credit if we cancel), `/privacy` policy.

## Marketing data (4 Dec 2026)

- Short links in `next.config.ts` (`/lucky`, `/maddi`, `/lucky-story`, `/maddi-story`, `/tiktok`) redirect to `/nye` with UTMs. `<Attribution />` in the layout saves the last tracked link in the `lm_src` cookie (30 days); waitlist and ticket rows store it plus "Where did you find us?" and postcode (`src/lib/attribution.ts`). `/admin` shows counts by link, answer and postcode.
- Meta pixel: ID in `src/lib/meta-pixel.ts` (empty = off). `<MetaPixel />` sends PageView except on `/admin` and `/unsubscribe`, `TicketForm` sends InitiateCheckout, `<TrackPurchase />` sends Purchase from the NYE and park booked pages. Automatic form tracking is off because our forms ask about health. Keep `/privacy` in step with it.
- Paid ads use `utm_source=meta-ad&utm_medium=paid&utm_campaign=<event>&utm_content=<ad>`, so `/admin` counts tickets per ad without the pixel.
- Daily 9am Melbourne: Vercel cron (`vercel.json`, 22:00 and 23:00 UTC, the route only runs at Melbourne hour 9) hits `/api/cron/daily`, saves a `daily_stats` row and emails the rundown via Resend. `/admin/rundown` sends it now; `/admin/daily.csv` is the history.

## Environment variables (set in Vercel, never commit)

- `DATABASE_URL` (Neon via Vercel Storage)
- `STRIPE_SECRET_KEY` (test key until the real-payment test)
- `STRIPE_WEBHOOK_SECRET` (signing secret of the webhook endpoint)
- `NYE_TICKETS_PAUSED` (set to `1` to stop NYE ticket sales)
- `CRON_SECRET` (any long random string; Vercel sends it to the cron route)
- `RESEND_API_KEY`, `REPORT_EMAIL` (daily rundown; sender is onboarding@resend.dev until the domain is verified in Resend, set `REPORT_FROM` after)
- `WAITLIST_FROM` (e.g. `The Lucky Mat <hello@theluckymat.com>`, only once theluckymat.com is verified in Resend)
- `ADMIN_PASSWORD` (password for /admin, username `lucky`; gate is in `src/proxy.ts`)

## Commands

- `npm run dev`, `npm run build`, `npm run lint`. Run build and lint before every push.
