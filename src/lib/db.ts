import "server-only";
import { neon } from "@neondatabase/serverless";

// Neon via the Vercel Storage integration sets DATABASE_URL.
let _sql: ReturnType<typeof neon> | null = null;
let _ready: Promise<void> | null = null;

export function sql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Add Neon in Vercel Storage.");
    _sql = neon(url);
  }
  return _sql;
}

// Idempotent schema setup, run once per server instance before the first query.
export function ready() {
  if (!_ready) {
    const q = sql();
    _ready = (async () => {
      await q`
        CREATE TABLE IF NOT EXISTS park_bookings (
          id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          class_date    date NOT NULL,
          spots         smallint NOT NULL CHECK (spots IN (1, 2)),
          amount_cents  integer NOT NULL,
          status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'credited')),
          name          text NOT NULL,
          email         text NOT NULL,
          phone         text,
          mate_name     text,
          mate_email    text,
          health_ok     boolean NOT NULL DEFAULT false,
          stripe_session_id text UNIQUE,
          created_at    timestamptz NOT NULL DEFAULT now(),
          paid_at       timestamptz
        )`;
      await q`CREATE INDEX IF NOT EXISTS park_bookings_class_idx ON park_bookings (class_date, status)`;
      await q`
        CREATE TABLE IF NOT EXISTS nye_waitlist (
          id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          name          text NOT NULL,
          email         text NOT NULL UNIQUE,
          phone         text,
          instagram     text,
          tickets       smallint NOT NULL DEFAULT 1 CHECK (tickets BETWEEN 1 AND 10),
          news_ok       boolean NOT NULL DEFAULT false,
          created_at    timestamptz NOT NULL DEFAULT now(),
          updated_at    timestamptz NOT NULL DEFAULT now()
        )`;
      await q`
        CREATE TABLE IF NOT EXISTS nye_tickets (
          id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          qty           smallint NOT NULL CHECK (qty BETWEEN 1 AND 10),
          amount_cents  integer NOT NULL,
          paid_cents    integer,
          discount_cents integer NOT NULL DEFAULT 0,
          promo_code    text,
          status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
          name          text NOT NULL,
          email         text NOT NULL,
          phone         text,
          guests        text,
          health_ok     boolean NOT NULL DEFAULT false,
          stripe_session_id text UNIQUE,
          created_at    timestamptz NOT NULL DEFAULT now(),
          paid_at       timestamptz
        )`;
      // Where each sign-up came from (added 4 Dec 2026). See src/lib/attribution.ts.
      for (const t of ["nye_waitlist", "nye_tickets"] as const) {
        await q.query(
          `ALTER TABLE ${t}
             ADD COLUMN IF NOT EXISTS heard text,
             ADD COLUMN IF NOT EXISTS postcode text,
             ADD COLUMN IF NOT EXISTS utm_source text,
             ADD COLUMN IF NOT EXISTS utm_medium text,
             ADD COLUMN IF NOT EXISTS utm_campaign text,
             ADD COLUMN IF NOT EXISTS utm_content text,
             ADD COLUMN IF NOT EXISTS referrer text,
             ADD COLUMN IF NOT EXISTS landing text`,
        );
      }
      // One row per waitlist address the "tickets are on sale" reminder went to (added 9 Dec 2026).
      await q`
        CREATE TABLE IF NOT EXISTS nye_reminder_emails (
          email      text PRIMARY KEY,
          resend_id  text,
          sent_at    timestamptz NOT NULL DEFAULT now()
        )`;
      // One row per address per reminder round (added 26 Dec 2026). Round 1 lives in
      // nye_reminder_emails above; later rounds go here so each round reaches everyone once.
      await q`
        CREATE TABLE IF NOT EXISTS nye_reminder_rounds (
          round      text NOT NULL,
          email      text NOT NULL,
          resend_id  text,
          sent_at    timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (round, email)
        )`;
      // When the booking confirmation email went out (added 9 Dec 2026). See src/lib/nye-confirm.ts.
      await q`ALTER TABLE nye_tickets ADD COLUMN IF NOT EXISTS confirm_sent_at timestamptz`;
      // One row per Melbourne day, written by the 9am cron (src/app/api/cron/daily).
      await q`
        CREATE TABLE IF NOT EXISTS daily_stats (
          day             date PRIMARY KEY,
          waitlist_people integer NOT NULL,
          waitlist_slots  integer NOT NULL,
          waitlist_new    integer NOT NULL,
          news_ok         integer NOT NULL,
          tickets_paid    integer NOT NULL,
          tickets_cents   integer NOT NULL,
          by_link         jsonb,
          by_heard        jsonb,
          emailed_at      timestamptz,
          created_at      timestamptz NOT NULL DEFAULT now()
        )`;
      // One row per address the NYE code email went to, so a second press never re-sends.
      await q`
        CREATE TABLE IF NOT EXISTS nye_code_emails (
          email      text PRIMARY KEY,
          resend_id  text,
          sent_at    timestamptz NOT NULL DEFAULT now()
        )`;
      await q`
        CREATE TABLE IF NOT EXISTS email_optout (
          email      text PRIMARY KEY,
          created_at timestamptz NOT NULL DEFAULT now()
        )`;
    })().catch((e) => {
      _ready = null;
      throw e;
    });
  }
  return _ready;
}
