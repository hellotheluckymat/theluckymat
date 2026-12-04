import "server-only";
import { heardLabel } from "./attribution";
import { ready, sql } from "./db";
import { NYE } from "./nye";
import { nyeByHeard, nyeByLink, type SourceCount } from "./nye-db";

export type DailyStats = {
  day: string;
  waitlistPeople: number;
  waitlistSlots: number;
  waitlistNew: number;
  newSlots: number;
  newsOk: number;
  ticketsPaid: number;
  ticketsCents: number;
  byLink: SourceCount[];
  byHeard: SourceCount[];
  newNames: string[];
};

export function melbourneNow() {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Melbourne",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) % 24 };
}

type WaitRow = { people: number; slots: number; news_ok: number; new_people: number; new_slots: number };
type TicketRow = { sold: number; cents: number };

// Takes today's numbers and saves them, one row per Melbourne day.
export async function collectDaily(day: string): Promise<DailyStats> {
  await ready();
  const q = sql();
  const [w] = (await q`
    SELECT COUNT(*)::int AS people, COALESCE(SUM(tickets), 0)::int AS slots,
           COUNT(*) FILTER (WHERE news_ok)::int AS news_ok,
           COUNT(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS new_people,
           COALESCE(SUM(tickets) FILTER (WHERE created_at > now() - interval '24 hours'), 0)::int AS new_slots
    FROM nye_waitlist`) as WaitRow[];
  const [t] = (await q`
    SELECT COALESCE(SUM(qty), 0)::int AS sold, COALESCE(SUM(COALESCE(paid_cents, amount_cents)), 0)::int AS cents
    FROM nye_tickets WHERE status = 'paid'`) as TicketRow[];
  const newRows = (await q`
    SELECT name FROM nye_waitlist WHERE created_at > now() - interval '24 hours' ORDER BY created_at`) as {
    name: string;
  }[];
  const [byLink, byHeard] = await Promise.all([nyeByLink(), nyeByHeard()]);

  await q`
    INSERT INTO daily_stats (day, waitlist_people, waitlist_slots, waitlist_new, news_ok, tickets_paid, tickets_cents, by_link, by_heard)
    VALUES (${day}, ${w.people}, ${w.slots}, ${w.new_people}, ${w.news_ok}, ${t.sold}, ${t.cents},
            ${JSON.stringify(byLink)}, ${JSON.stringify(byHeard)})
    ON CONFLICT (day) DO UPDATE SET
      waitlist_people = EXCLUDED.waitlist_people, waitlist_slots = EXCLUDED.waitlist_slots,
      waitlist_new = EXCLUDED.waitlist_new, news_ok = EXCLUDED.news_ok, tickets_paid = EXCLUDED.tickets_paid,
      tickets_cents = EXCLUDED.tickets_cents, by_link = EXCLUDED.by_link, by_heard = EXCLUDED.by_heard`;

  return {
    day,
    waitlistPeople: w.people,
    waitlistSlots: w.slots,
    waitlistNew: w.new_people,
    newSlots: w.new_slots,
    newsOk: w.news_ok,
    ticketsPaid: t.sold,
    ticketsCents: t.cents,
    byLink,
    byHeard,
    newNames: newRows.map((r) => r.name),
  };
}

export async function alreadyEmailed(day: string) {
  await ready();
  const rows = (await sql()`SELECT 1 FROM daily_stats WHERE day = ${day} AND emailed_at IS NOT NULL`) as unknown[];
  return rows.length > 0;
}

export async function markEmailed(day: string) {
  await ready();
  await sql()`UPDATE daily_stats SET emailed_at = now() WHERE day = ${day}`;
}

export type DailyRow = {
  day: string;
  waitlist_people: number;
  waitlist_slots: number;
  waitlist_new: number;
  news_ok: number;
  tickets_paid: number;
  tickets_cents: number;
};

export async function dailyHistory(): Promise<DailyRow[]> {
  await ready();
  return (await sql()`
    SELECT to_char(day, 'YYYY-MM-DD') AS day, waitlist_people, waitlist_slots, waitlist_new, news_ok,
           tickets_paid, tickets_cents
    FROM daily_stats ORDER BY day`) as DailyRow[];
}

const top = (rows: SourceCount[], label: (s: string) => string = (s) => s) =>
  rows
    .slice(0, 5)
    .map((r) => `  ${label(r.channel)}: ${r.waitlist} waitlist, ${r.tickets} tickets`)
    .join("\n") || "  Nothing yet";

export function rundownText(d: DailyStats) {
  const newcomers = d.newNames.length ? `: ${d.newNames.join(", ")}` : "";
  return [
    `NYE waitlist, ${d.day}`,
    "",
    `${d.waitlistPeople} people on the waitlist (each one a different email)`,
    `${d.waitlistSlots} tickets asked for, out of ${NYE.capacity} mats`,
    `${d.waitlistNew} new since yesterday, asking for ${d.newSlots} tickets${newcomers}`,
    `${d.newsOk} said yes to club news`,
    "",
    `Tickets sold: ${d.ticketsPaid} of ${NYE.capacity}, $${(d.ticketsCents / 100).toFixed(0)} taken`,
    "",
    "Where they came from (tracked link)",
    top(d.byLink),
    "",
    "Where they say they found us",
    top(d.byHeard, (c) => heardLabel(c)),
    "",
    "Full list: theluckymat.com/admin",
  ].join("\n");
}

// Resend's HTTP API, no SDK. Until theluckymat.com is verified in Resend, the sender is
// onboarding@resend.dev, which can only email the address the Resend account was made with.
export async function sendRundown(d: DailyStats) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.REPORT_EMAIL;
  if (!key || !to) return { sent: false, why: "RESEND_API_KEY or REPORT_EMAIL not set" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.REPORT_FROM || "The Lucky Mat <onboarding@resend.dev>",
      to: to.split(",").map((s) => s.trim()),
      subject: `NYE waitlist: ${d.waitlistPeople} people, ${d.waitlistSlots} tickets wanted (+${d.waitlistNew} today)`,
      text: rundownText(d),
    }),
  });
  if (!res.ok) return { sent: false, why: `Resend ${res.status}: ${(await res.text()).slice(0, 200)}` };
  return { sent: true, why: "" };
}
