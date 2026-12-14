import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { ready, sql } from "./db";
import { colours } from "./brand";
import { businessLine } from "./business";
import { NYE } from "./nye";

// The one-off "your code is in" email to the NYE waitlist, sent from /admin/email.
export const NYE_CODE = "FRIENDSOFLUCKY";
const SITE = "https://theluckymat.com";
export const NYE_CODE_LINK = `${SITE}/nye?code=${NYE_CODE}`;
export const NYE_EMAIL_SUBJECT = `Welcome to Club Lucky: your NYE code ${NYE_CODE}`;

// Bulk sends need a sender on a domain verified in Resend. onboarding@resend.dev only
// reaches the Resend account owner, so it is fine for the test and nothing else.
export const waitlistFrom = () => process.env.WAITLIST_FROM || process.env.REPORT_FROM || "";

// ---------- Unsubscribe links ----------

const secret = () => process.env.CRON_SECRET || process.env.ADMIN_PASSWORD || "";
export const optoutToken = (email: string) =>
  createHmac("sha256", secret()).update(email.toLowerCase()).digest("base64url").slice(0, 32);
export function optoutValid(email: string, token: string) {
  if (!secret() || !email || !token) return false;
  const a = Buffer.from(optoutToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const optoutLink = (email: string) =>
  `${SITE}/unsubscribe?e=${encodeURIComponent(email)}&t=${optoutToken(email)}`;

export async function optOut(email: string) {
  await ready();
  const e = email.toLowerCase();
  await sql()`INSERT INTO email_optout (email) VALUES (${e}) ON CONFLICT DO NOTHING`;
  await sql()`UPDATE nye_waitlist SET news_ok = false WHERE email = ${e}`;
}

// ---------- The email ----------

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

// Copy by Liam, 6 Dec 2026.
export function codeEmailText(name: string, email: string) {
  return `Hi ${firstName(name)},

THANKYOU for supporting The Lucky Mat's first event, you're now an official member of Club Lucky.

Tickets for Sweat out the year open to the Club at 9am, Mon 7 Dec and you get first pick. Link is below.

Book your mat (the code fills itself in):
${NYE_CODE_LINK}

Your code: ${NYE_CODE}
Gets you 50% off your ticket, pays to be part of the Club right?
Book with the email you joined the waitlist with so we know you're part of Club Lucky.

Event details:
${NYE.dateLabel}, ${NYE.time}
45 minutes of mat Pilates with Maddi, then coffee or matcha, time to mingle and a gift bag for every mat. We'll share location details closer to the event.

${NYE.capacity} mats only, so get in quick!

See you on the mat,
Maddi and The Lucky Mat

You're getting this because you joined the NYE waitlist at theluckymat.com.
Unsubscribe: ${optoutLink(email)}
${businessLine()}`;
}

export function codeEmailHtml(name: string, email: string) {
  const c = colours;
  const p = `margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${c.chocolate}`;
  return `<!doctype html><html><body style="margin:0;background:${c.cream}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${c.cream}">
<tr><td style="background:${c.red};padding:20px 24px;font-family:Georgia,serif;font-size:14px;letter-spacing:3px;text-transform:uppercase;color:${c.cream}">The Lucky Mat · Club Lucky</td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 20px;font-family:Arial Black,Arial,sans-serif;font-size:34px;line-height:1.05;color:${c.red}">sweat out the year</h1>
<p style="${p}">Hi ${esc(firstName(name))},</p>
<p style="${p}">THANKYOU for supporting The Lucky Mat's first event, you're now an official member of Club Lucky.</p>
<p style="${p}">Tickets for Sweat out the year open to the Club at <strong>9am, Mon 7 Dec</strong> and you get first pick. Link is below.</p>
<p style="margin:0 0 24px"><a href="${NYE_CODE_LINK}" style="display:inline-block;background:${c.red};color:${c.cream};font-family:Arial,Helvetica,sans-serif;font-weight:bold;font-size:16px;text-decoration:none;padding:14px 24px">Book your mat</a></p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:2px solid ${c.red};background:${c.ice}"><tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;color:${c.red}">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase">Your code</div>
<div style="font-family:Courier New,monospace;font-size:26px;font-weight:bold;letter-spacing:2px">${NYE_CODE}</div>
<div style="font-size:14px">Gets you 50% off your ticket, pays to be part of the Club right?</div>
</td></tr></table>
<p style="${p}">Book with the email you joined the waitlist with so we know you're part of Club Lucky.</p>
<p style="${p}"><strong>Event details</strong><br>${NYE.dateLabel}, ${NYE.time}<br>45 minutes of mat Pilates with Maddi, then coffee or matcha, time to mingle and a gift bag for every mat. We'll share location details closer to the event.</p>
<p style="${p}">${NYE.capacity} mats only, so get in quick!</p>
<p style="${p}">See you on the mat,<br>Maddi and The Lucky Mat</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:2px solid ${c.linen};font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${c.chocolate}">
You're getting this because you joined the NYE waitlist at theluckymat.com. <a href="${optoutLink(email)}" style="color:${c.red}">Unsubscribe</a><br>${esc(businessLine())}
</td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- Who gets it ----------

export type Recipient = { name: string; email: string };

export async function codeEmailStatus() {
  await ready();
  const rows = (await sql()`
    SELECT
      (SELECT count(*) FROM nye_waitlist)::int AS total,
      (SELECT count(*) FROM nye_code_emails)::int AS sent,
      (SELECT count(*) FROM nye_waitlist w WHERE w.email IN (SELECT email FROM email_optout))::int AS opted_out,
      (SELECT count(*) FROM nye_waitlist w
        WHERE w.email NOT IN (SELECT email FROM nye_code_emails)
          AND w.email NOT IN (SELECT email FROM email_optout))::int AS to_go`) as {
    total: number;
    sent: number;
    opted_out: number;
    to_go: number;
  }[];
  return rows[0];
}

async function unsent(): Promise<Recipient[]> {
  await ready();
  return (await sql()`
    SELECT w.name, w.email FROM nye_waitlist w
    WHERE w.email NOT IN (SELECT email FROM nye_code_emails)
      AND w.email NOT IN (SELECT email FROM email_optout)
    ORDER BY w.created_at`) as Recipient[];
}

// ---------- Sending (Resend HTTP API) ----------

type Result = { ok: boolean; message: string };

export async function sendCodeTest(to: string): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, message: "RESEND_API_KEY isn't set in Vercel." };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: waitlistFrom() || "The Lucky Mat <onboarding@resend.dev>",
      to: [to],
      subject: `[Test] ${NYE_EMAIL_SUBJECT}`,
      html: codeEmailHtml("Liam", to),
      text: codeEmailText("Liam", to),
    }),
  });
  if (!res.ok) return { ok: false, message: `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}` };
  return { ok: true, message: `Test sent to ${to}. Check your inbox.` };
}

export async function sendCodeToWaitlist(): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  const from = waitlistFrom();
  if (!key) return { ok: false, message: "RESEND_API_KEY isn't set in Vercel." };
  if (!from || from.includes("resend.dev"))
    return { ok: false, message: "Verify theluckymat.com in Resend and set WAITLIST_FROM in Vercel first." };

  const people = await unsent();
  if (people.length === 0) return { ok: true, message: "Everyone on the waitlist already has the code." };

  let sent = 0;
  for (let i = 0; i < people.length; i += 100) {
    const chunk = people.slice(i, i + 100);
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        // Resend drops a repeat of the same batch within 24 hours.
        "idempotency-key": `nye-code/${chunk.map((p) => p.email).join(",")}`.slice(0, 256),
      },
      body: JSON.stringify(
        chunk.map((p) => ({
          from,
          to: [p.email],
          subject: NYE_EMAIL_SUBJECT,
          html: codeEmailHtml(p.name, p.email),
          text: codeEmailText(p.name, p.email),
          headers: { "List-Unsubscribe": `<${optoutLink(p.email)}>` },
        })),
      ),
    });
    if (!res.ok) {
      const why = `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}`;
      return { ok: false, message: sent ? `Sent ${sent}, then stopped. ${why}` : why };
    }
    const data = ((await res.json()) as { data?: { id: string }[] }).data ?? [];
    // One statement for the whole batch, so it's recorded all or nothing.
    const emails = chunk.map((p) => p.email);
    const ids = chunk.map((_, j) => data[j]?.id ?? "");
    await sql()`INSERT INTO nye_code_emails (email, resend_id)
      SELECT e, NULLIF(i, '') FROM unnest(${emails}::text[], ${ids}::text[]) AS t(e, i)
      ON CONFLICT DO NOTHING`;
    sent += chunk.length;
  }
  return { ok: true, message: `Sent the code to ${sent} ${sent === 1 ? "person" : "people"}.` };
}
