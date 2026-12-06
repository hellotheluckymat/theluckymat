import "server-only";
import { ready, sql } from "./db";
import type { Source } from "./attribution";
import { NYE } from "./nye";

// ---------- Waitlist ----------

type WaitlistEntry = {
  name: string;
  email: string;
  phone: string;
  instagram: string | null;
  tickets: number;
  newsOk: boolean;
  heard: string | null;
  postcode: string | null;
  source: Source;
};

// Joining twice with the same email updates the entry instead of adding a second one.
export async function joinWaitlist(w: WaitlistEntry) {
  await ready();
  await sql()`
    INSERT INTO nye_waitlist (name, email, phone, instagram, tickets, news_ok, heard, postcode,
      utm_source, utm_medium, utm_campaign, utm_content, referrer, landing)
    VALUES (${w.name}, ${w.email}, ${w.phone}, ${w.instagram}, ${w.tickets}, ${w.newsOk}, ${w.heard}, ${w.postcode},
      ${w.source.utmSource}, ${w.source.utmMedium}, ${w.source.utmCampaign}, ${w.source.utmContent},
      ${w.source.referrer}, ${w.source.landing})
    ON CONFLICT (email) DO UPDATE SET
      name = EXCLUDED.name, phone = EXCLUDED.phone, instagram = COALESCE(EXCLUDED.instagram, nye_waitlist.instagram),
      tickets = EXCLUDED.tickets, news_ok = nye_waitlist.news_ok OR EXCLUDED.news_ok,
      heard = COALESCE(nye_waitlist.heard, EXCLUDED.heard), postcode = COALESCE(EXCLUDED.postcode, nye_waitlist.postcode),
      utm_source = COALESCE(nye_waitlist.utm_source, EXCLUDED.utm_source),
      utm_medium = CASE WHEN nye_waitlist.utm_source IS NULL THEN EXCLUDED.utm_medium ELSE nye_waitlist.utm_medium END,
      utm_campaign = CASE WHEN nye_waitlist.utm_source IS NULL THEN EXCLUDED.utm_campaign ELSE nye_waitlist.utm_campaign END,
      utm_content = CASE WHEN nye_waitlist.utm_source IS NULL THEN EXCLUDED.utm_content ELSE nye_waitlist.utm_content END,
      referrer = COALESCE(nye_waitlist.referrer, EXCLUDED.referrer), landing = COALESCE(nye_waitlist.landing, EXCLUDED.landing),
      updated_at = now()`;
}

export async function onWaitlist(email: string): Promise<boolean> {
  await ready();
  const rows = (await sql()`SELECT 1 FROM nye_waitlist WHERE lower(trim(email)) = ${email.trim().toLowerCase()} LIMIT 1`) as unknown[];
  return rows.length > 0;
}

export type WaitlistRow = {
  name: string;
  email: string;
  phone: string | null;
  instagram: string | null;
  tickets: number;
  news_ok: boolean;
  heard: string | null;
  postcode: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  referrer: string | null;
  joined: string;
};

export async function waitlist(): Promise<WaitlistRow[]> {
  await ready();
  return (await sql()`
    SELECT name, email, phone, instagram, tickets, news_ok, heard, postcode,
           utm_source, utm_medium, utm_campaign, utm_content, referrer,
           to_char(created_at AT TIME ZONE 'Australia/Melbourne', 'YYYY-MM-DD HH24:MI') AS joined
    FROM nye_waitlist ORDER BY created_at`) as WaitlistRow[];
}

// ---------- Tickets ----------

// A pending order holds its tickets while Stripe Checkout is open (sessions expire after 30 min).
const HOLD_MINUTES = 35;
const LOCK_KEY = 920261231; // NYE ticket lock, kept apart from the park date locks

export async function nyeTicketsTaken(): Promise<number> {
  await ready();
  const rows = (await sql()`
    SELECT COALESCE(SUM(qty), 0)::int AS taken FROM nye_tickets
    WHERE status = 'paid'
       OR (status = 'pending' AND created_at > now() - make_interval(mins => ${HOLD_MINUTES}))`) as { taken: number }[];
  return rows[0]?.taken ?? 0;
}

export async function nyeTicketsLeft() {
  return Math.max(0, NYE.capacity - (await nyeTicketsTaken()));
}

type NewOrder = {
  qty: number;
  amountCents: number;
  name: string;
  email: string;
  phone: string;
  guests: string | null;
  heard: string | null;
  postcode: string | null;
  source: Source;
};

// Inserts a pending order only if there's still room. Returns the id, or null when sold out.
export async function holdNyeTickets(o: NewOrder): Promise<string | null> {
  await ready();
  const q = sql();
  const [, rows] = (await q.transaction([
    q`SELECT pg_advisory_xact_lock(${LOCK_KEY})`,
    q`
      INSERT INTO nye_tickets (qty, amount_cents, name, email, phone, guests, health_ok, heard, postcode,
        utm_source, utm_medium, utm_campaign, utm_content, referrer, landing)
      SELECT ${o.qty}, ${o.amountCents}, ${o.name}, ${o.email}, ${o.phone}, ${o.guests}, true, ${o.heard}, ${o.postcode},
        ${o.source.utmSource}, ${o.source.utmMedium}, ${o.source.utmCampaign}, ${o.source.utmContent},
        ${o.source.referrer}, ${o.source.landing}
      WHERE (
        SELECT COALESCE(SUM(qty), 0) FROM nye_tickets
        WHERE status = 'paid'
           OR (status = 'pending' AND created_at > now() - make_interval(mins => ${HOLD_MINUTES}))
      ) + ${o.qty} <= ${NYE.capacity}
      RETURNING id`,
  ])) as [unknown, { id: string }[]];
  return rows[0]?.id ?? null;
}

export async function attachNyeSession(id: string, sessionId: string) {
  await ready();
  await sql()`UPDATE nye_tickets SET stripe_session_id = ${sessionId} WHERE id = ${id}`;
}

export async function markNyePaid(
  id: string,
  sessionId: string,
  paidCents: number | null,
  discountCents: number,
  promoCode: string | null,
) {
  await ready();
  await sql()`
    UPDATE nye_tickets SET status = 'paid', paid_at = now(), stripe_session_id = ${sessionId},
      paid_cents = ${paidCents}, discount_cents = ${discountCents}, promo_code = ${promoCode}
    WHERE id = ${id} AND status IN ('pending', 'cancelled')`;
}

export async function markNyeCancelled(id: string) {
  await ready();
  await sql()`UPDATE nye_tickets SET status = 'cancelled' WHERE id = ${id} AND status = 'pending'`;
}

export type NyeOrder = {
  id: string;
  qty: number;
  amount_cents: number;
  paid_cents: number | null;
  status: string;
  name: string;
  stripe_session_id: string | null;
};

export async function getNyeOrder(id: string): Promise<NyeOrder | null> {
  await ready();
  const rows = (await sql()`
    SELECT id, qty, amount_cents, paid_cents, status, name, stripe_session_id
    FROM nye_tickets WHERE id = ${id}`) as NyeOrder[];
  return rows[0] ?? null;
}

export type NyeRosterRow = {
  id: string;
  qty: number;
  amount_cents: number;
  paid_cents: number | null;
  discount_cents: number;
  promo_code: string | null;
  name: string;
  email: string;
  phone: string | null;
  guests: string | null;
  heard: string | null;
  postcode: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  referrer: string | null;
  paid_at: string | null;
};

export async function nyeRoster(): Promise<NyeRosterRow[]> {
  await ready();
  return (await sql()`
    SELECT id, qty, amount_cents, paid_cents, discount_cents, promo_code, name, email, phone, guests,
           heard, postcode, utm_source, utm_medium, utm_campaign, utm_content, referrer,
           to_char(paid_at AT TIME ZONE 'Australia/Melbourne', 'DD Mon HH24:MI') AS paid_at
    FROM nye_tickets WHERE status = 'paid' ORDER BY paid_at`) as NyeRosterRow[];
}

// ---------- Where sign-ups came from ----------

export type SourceCount = { channel: string; waitlist: number; tickets: number };

// Tracked link first (source / medium / content), then outside referrer, then "direct".
// Tickets count paid tickets, not orders.
export async function nyeByLink(): Promise<SourceCount[]> {
  await ready();
  return (await sql()`
    WITH x AS (
      SELECT utm_source, utm_medium, utm_content, referrer, 1 AS w, 0 AS t FROM nye_waitlist
      UNION ALL
      SELECT utm_source, utm_medium, utm_content, referrer, 0, qty FROM nye_tickets WHERE status = 'paid'
    )
    SELECT COALESCE(NULLIF(concat_ws(' / ', utm_source, utm_medium, utm_content), ''),
                    'from ' || referrer, 'direct or unknown') AS channel,
           SUM(w)::int AS waitlist, SUM(t)::int AS tickets
    FROM x GROUP BY 1 ORDER BY SUM(w) + SUM(t) DESC, 1`) as SourceCount[];
}

export async function nyeByHeard(): Promise<SourceCount[]> {
  await ready();
  return (await sql()`
    WITH x AS (
      SELECT heard, 1 AS w, 0 AS t FROM nye_waitlist
      UNION ALL
      SELECT heard, 0, qty FROM nye_tickets WHERE status = 'paid'
    )
    SELECT COALESCE(heard, 'not asked') AS channel, SUM(w)::int AS waitlist, SUM(t)::int AS tickets
    FROM x GROUP BY 1 ORDER BY SUM(w) + SUM(t) DESC, 1`) as SourceCount[];
}

export async function nyeByPostcode(): Promise<SourceCount[]> {
  await ready();
  return (await sql()`
    WITH x AS (
      SELECT postcode, 1 AS w, 0 AS t FROM nye_waitlist
      UNION ALL
      SELECT postcode, 0, qty FROM nye_tickets WHERE status = 'paid'
    )
    SELECT postcode AS channel, SUM(w)::int AS waitlist, SUM(t)::int AS tickets
    FROM x WHERE postcode IS NOT NULL GROUP BY 1 ORDER BY SUM(w) + SUM(t) DESC, 1 LIMIT 20`) as SourceCount[];
}
