import "server-only";
import { colours } from "./brand";
import { businessLine } from "./business";
import { ready, sql } from "./db";
import { NYE } from "./nye";
import { NYE_CODE, NYE_CODE_LINK, optoutLink, waitlistFrom } from "./waitlist-email";

// "Tickets are on sale, your code still works" reminder, sent from /admin/reminder to waitlist
// members who haven't bought. Skips anyone with a paid ticket on the same email, anyone who
// unsubscribed, and anyone who already had this reminder.

export const REMINDER_SUBJECT = `Tickets are on sale: your Club Lucky code still works`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

export function reminderText(name: string, email: string) {
  return `Hi ${firstName(name)},

Tickets for Sweat out the year are on sale now, and as part of Club Lucky your code still works.

Book your mat (the code fills itself in):
${NYE_CODE_LINK}

Your code: ${NYE_CODE}
Gets you 50% off your ticket. Ends 11:59pm Wed 30 Dec.

Event details:
${NYE.dateLabel}, ${NYE.time}
45 minutes of mat Pilates with Maddi, then coffee or matcha, time to mingle and a gift bag for every mat. We'll share location details closer to the event.

Mats are going, so get in quick!

See you on the mat,
The Lucky Mat

You're getting this because you joined the NYE waitlist at theluckymat.com.
Unsubscribe: ${optoutLink(email)}
${businessLine()}`;
}

export function reminderHtml(name: string, email: string) {
  const c = colours;
  const p = `margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${c.chocolate}`;
  return `<!doctype html><html><body style="margin:0;background:${c.cream}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${c.cream}">
<tr><td style="background:${c.red};padding:20px 24px;font-family:Georgia,serif;font-size:14px;letter-spacing:3px;text-transform:uppercase;color:${c.cream}">The Lucky Mat · Club Lucky</td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 20px;font-family:Arial Black,Arial,sans-serif;font-size:34px;line-height:1.05;color:${c.red}">sweat out the year</h1>
<p style="${p}">Hi ${esc(firstName(name))},</p>
<p style="${p}">Tickets for Sweat out the year are on sale now, and as part of Club Lucky your code still works.</p>
<p style="margin:0 0 24px"><a href="${NYE_CODE_LINK}" style="display:inline-block;background:${c.red};color:${c.cream};font-family:Arial,Helvetica,sans-serif;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 24px">Book your mat</a></p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:2px solid ${c.red};background:${c.ice}"><tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;color:${c.red}">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase">Your code</div>
<div style="font-family:Courier New,monospace;font-size:26px;font-weight:bold;letter-spacing:2px">${NYE_CODE}</div>
<div style="font-size:14px">Gets you 50% off your ticket. Ends 11:59pm Wed 30 Dec.</div>
</td></tr></table>
<p style="${p}"><strong>Event details</strong><br>${NYE.dateLabel}, ${NYE.time}<br>45 minutes of mat Pilates with Maddi, then coffee or matcha, time to mingle and a gift bag for every mat. We'll share location details closer to the event.</p>
<p style="${p}">Mats are going, so get in quick!</p>
<p style="${p}">See you on the mat,<br>The Lucky Mat</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:2px solid ${c.linen};font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${c.chocolate}">
You're getting this because you joined the NYE waitlist at theluckymat.com. <a href="${optoutLink(email)}" style="color:${c.red}">Unsubscribe</a><br>${esc(businessLine())}
</td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- Who gets it ----------

type Recipient = { name: string; email: string };

export async function reminderStatus() {
  await ready();
  const rows = (await sql()`
    WITH w AS (
      SELECT lower(trim(email)) AS e FROM nye_waitlist
    ), booked AS (
      SELECT DISTINCT lower(trim(email)) AS e FROM nye_tickets WHERE status = 'paid'
    )
    SELECT
      (SELECT count(*) FROM w)::int AS total,
      (SELECT count(*) FROM w WHERE e IN (SELECT e FROM booked))::int AS booked,
      (SELECT count(*) FROM w WHERE e IN (SELECT lower(email) FROM email_optout)
         AND e NOT IN (SELECT e FROM booked))::int AS opted_out,
      (SELECT count(*) FROM w WHERE e IN (SELECT lower(email) FROM nye_reminder_emails))::int AS sent`) as {
    total: number;
    booked: number;
    opted_out: number;
    sent: number;
  }[];
  const toGo = (await recipients()).length;
  const from = waitlistFrom();
  return { ...rows[0], toGo, canSend: Boolean(process.env.RESEND_API_KEY && from && !from.includes("resend.dev")) };
}

async function recipients(): Promise<Recipient[]> {
  await ready();
  return (await sql()`
    SELECT w.name, w.email FROM nye_waitlist w
    WHERE lower(trim(w.email)) NOT IN (SELECT lower(trim(email)) FROM nye_tickets WHERE status = 'paid')
      AND lower(trim(w.email)) NOT IN (SELECT lower(email) FROM email_optout)
      AND lower(trim(w.email)) NOT IN (SELECT lower(email) FROM nye_reminder_emails)
    ORDER BY w.created_at`) as Recipient[];
}

// ---------- Sending (Resend HTTP API) ----------

type Result = { ok: boolean; message: string };

export async function sendReminderTest(to: string): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, message: "RESEND_API_KEY isn't set in Vercel." };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: waitlistFrom() || "The Lucky Mat <onboarding@resend.dev>",
      to: [to],
      subject: `[Test] ${REMINDER_SUBJECT}`,
      html: reminderHtml("Liam", to),
      text: reminderText("Liam", to),
    }),
  });
  if (!res.ok) return { ok: false, message: `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}` };
  return { ok: true, message: `Test sent to ${to}. Check your inbox.` };
}

export async function sendReminderToUnbooked(): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  const from = waitlistFrom();
  if (!key) return { ok: false, message: "RESEND_API_KEY isn't set in Vercel." };
  if (!from || from.includes("resend.dev")) return { ok: false, message: "Set WAITLIST_FROM in Vercel first." };

  const people = await recipients();
  if (people.length === 0) return { ok: true, message: "Nobody left to remind: everyone has booked or already had it." };

  let sent = 0;
  for (let i = 0; i < people.length; i += 100) {
    const chunk = people.slice(i, i + 100);
    let res: Response;
    try {
      res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
          "idempotency-key": `nye-reminder/${chunk.map((p) => p.email).join(",")}`.slice(0, 256),
        },
        body: JSON.stringify(
          chunk.map((p) => ({
            from,
            to: [p.email],
            subject: REMINDER_SUBJECT,
            html: reminderHtml(p.name, p.email),
            text: reminderText(p.name, p.email),
            headers: { "List-Unsubscribe": `<${optoutLink(p.email)}>` },
          })),
        ),
      });
    } catch (e) {
      const why = `Couldn't reach Resend: ${e instanceof Error ? e.message : String(e)}`;
      return { ok: false, message: sent ? `Sent ${sent}, then stopped. ${why}` : why };
    }
    if (!res.ok) {
      const why = `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}`;
      return { ok: false, message: sent ? `Sent ${sent}, then stopped. ${why}` : why };
    }
    const data = ((await res.json()) as { data?: { id: string }[] }).data ?? [];
    const emails = chunk.map((p) => p.email);
    const ids = chunk.map((_, j) => data[j]?.id ?? "");
    await sql()`INSERT INTO nye_reminder_emails (email, resend_id)
      SELECT e, NULLIF(i, '') FROM unnest(${emails}::text[], ${ids}::text[]) AS t(e, i)
      ON CONFLICT DO NOTHING`;
    sent += chunk.length;
  }
  return { ok: true, message: `Sent the reminder to ${sent} ${sent === 1 ? "person" : "people"}.` };
}
