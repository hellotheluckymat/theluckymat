import "server-only";
import { colours } from "./brand";
import { ready, sql } from "./db";
import { NYE } from "./nye";
import { waitlistFrom } from "./waitlist-email";

// Booking confirmation for NYE tickets. Sent once per paid order, straight after payment
// (from settleNyeSession), and from /admin/confirmations for anyone who paid before this existed.

const SITE = "https://theluckymat.com";
export const CONFIRM_SUBJECT = `You're in: ${NYE.title}, ${NYE.dateLabel}`;

export type ConfirmOrder = {
  id: string;
  name: string;
  email: string;
  qty: number;
  guests: string | null;
  paid_cents: number | null;
  amount_cents: number;
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";
const dollars = (c: number) => `$${(c / 100).toFixed(2).replace(/\.00$/, "")}`;
const ref = (id: string) => id.slice(0, 8).toUpperCase();
const mats = (n: number) => (n === 1 ? "1 mat" : `${n} mats`);

function lines(o: ConfirmOrder) {
  return {
    hi: `Hi ${firstName(o.name)},`,
    intro:
      o.qty === 1
        ? `You're in. Your mat is saved for ${NYE.title}, our first ever class, and you're officially part of Club Lucky.`
        : `You're in. Your ${o.qty} mats are saved for ${NYE.title}, our first ever class, and you're officially part of Club Lucky.`,
    booking: [
      `${NYE.dateLabel}, ${NYE.time}`,
      `${mats(o.qty)}${o.guests ? ` (with ${o.guests})` : ""}`,
      `Paid ${dollars(o.paid_cents ?? o.amount_cents)}`,
      `Booking ref ${ref(o.id)}`,
    ],
    plan: [
      "11am: 45 minutes of mat Pilates with Maddi",
      "11:45am: free coffee or matcha, and time to mingle",
      "A gift bag from our sponsors for every mat",
    ],
    where: NYE.place ? `Where: ${NYE.place}` : "Where: we'll send the location closer to the day.",
    map: NYE.place && NYE.placeMapUrl ? NYE.placeMapUrl : null,
    bring: "Bring water and something you can move in. We bring everything else.",
    help: "Need to change something? Just reply to this email.",
  };
}

export function confirmText(o: ConfirmOrder) {
  const l = lines(o);
  return `${l.hi}

${l.intro}

YOUR BOOKING
${l.booking.join("\n")}

HOW THE MORNING RUNS
${l.plan.join("\n")}

${l.where}${l.map ? `\nMap: ${l.map}` : ""}

${l.bring}

${l.help}

See you on the mat,
The Lucky Mat

Ticket terms: ${SITE}/nye/terms`;
}

export function confirmHtml(o: ConfirmOrder) {
  const c = colours;
  const l = lines(o);
  const p = `margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${c.chocolate}`;
  const label = `font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${c.red};margin:0 0 6px`;
  const list = (items: string[]) => items.map(esc).join("<br>");
  return `<!doctype html><html><body style="margin:0;background:${c.cream}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${c.cream}">
<tr><td style="background:${c.red};padding:20px 24px;font-family:Georgia,serif;font-size:14px;letter-spacing:3px;text-transform:uppercase;color:${c.cream}">The Lucky Mat · Club Lucky</td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 20px;font-family:Arial Black,Arial,sans-serif;font-size:34px;line-height:1.05;color:${c.red}">you're in</h1>
<p style="${p}">${esc(l.hi)}</p>
<p style="${p}">${esc(l.intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:2px solid ${c.red};background:${c.ice}"><tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${c.red}">
<div style="${label}">Your booking</div>${list(l.booking)}
</td></tr></table>
<p style="${label}">How the morning runs</p>
<p style="${p}">${list(l.plan)}</p>
<p style="${p}">${esc(l.where)}${l.map ? `<br><a href="${esc(l.map)}" style="color:${c.red}">Open in Maps</a>` : ""}</p>
<p style="${p}">${esc(l.bring)}</p>
<p style="${p}">${esc(l.help)}</p>
<p style="${p}">See you on the mat,<br>The Lucky Mat</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:2px solid ${c.linen};font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${c.chocolate}">
<a href="${SITE}/nye/terms" style="color:${c.red}">Ticket terms</a> · theluckymat.com
</td></tr>
</table></td></tr></table></body></html>`;
}

// ---------- Sending ----------

type Result = { ok: boolean; message: string };

function sender(): { key: string; from: string } | null {
  const key = process.env.RESEND_API_KEY ?? "";
  const from = waitlistFrom();
  return key && from && !from.includes("resend.dev") ? { key, from } : null;
}

async function resend(key: string, body: object, idem?: string) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(idem ? { "idempotency-key": idem } : {}),
    },
    body: JSON.stringify(body),
  });
}

const replyTo = () => (process.env.REPORT_EMAIL ?? "").split(",")[0].trim() || undefined;

// Claims the order first, so the webhook and the booked page can't both send it.
export async function sendNyeConfirmation(id: string): Promise<Result> {
  const s = sender();
  if (!s) return { ok: false, message: "Email isn't set up (RESEND_API_KEY and WAITLIST_FROM)." };
  await ready();
  const rows = (await sql()`
    UPDATE nye_tickets SET confirm_sent_at = now()
    WHERE id = ${id} AND status = 'paid' AND confirm_sent_at IS NULL
    RETURNING id, name, email, qty, guests, paid_cents, amount_cents`) as ConfirmOrder[];
  const o = rows[0];
  if (!o) return { ok: true, message: "Already sent." };

  // Any failure releases the claim, so the next try or the admin catch-up can send it.
  const release = () => sql()`UPDATE nye_tickets SET confirm_sent_at = NULL WHERE id = ${o.id}`;
  let res: Response;
  try {
    res = await resend(
      s.key,
      {
        from: s.from,
        to: [o.email],
        reply_to: replyTo(),
        subject: CONFIRM_SUBJECT,
        html: confirmHtml(o),
        text: confirmText(o),
      },
      `nye-confirm/${o.id}`,
    );
  } catch (e) {
    await release();
    return { ok: false, message: `Couldn't reach Resend: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (!res.ok) {
    await release();
    return { ok: false, message: `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}` };
  }
  return { ok: true, message: `Sent to ${o.email}.` };
}

export async function confirmStatus() {
  await ready();
  const rows = (await sql()`
    SELECT count(*)::int AS paid,
           count(confirm_sent_at)::int AS sent
    FROM nye_tickets WHERE status = 'paid'`) as { paid: number; sent: number }[];
  return { ...rows[0], toGo: rows[0].paid - rows[0].sent, canSend: sender() !== null };
}

export async function sendMissingConfirmations(): Promise<Result> {
  await ready();
  const ids = (await sql()`
    SELECT id FROM nye_tickets WHERE status = 'paid' AND confirm_sent_at IS NULL ORDER BY paid_at`) as {
    id: string;
  }[];
  if (ids.length === 0) return { ok: true, message: "Everyone who's paid already has their confirmation." };
  let sent = 0;
  for (const { id } of ids) {
    const r = await sendNyeConfirmation(id);
    if (!r.ok) return { ok: false, message: sent ? `Sent ${sent}, then stopped. ${r.message}` : r.message };
    sent++;
  }
  return { ok: true, message: `Sent ${sent} confirmation${sent === 1 ? "" : "s"}.` };
}

export const SAMPLE_ORDER: ConfirmOrder = {
  id: "a1b2c3d4-0000-0000-0000-000000000000",
  name: "Sam Lucky",
  email: "sam@example.com",
  qty: 2,
  guests: "Jess",
  paid_cents: 4000,
  amount_cents: 8000,
};

export async function sendConfirmTest(to: string): Promise<Result> {
  const s = sender();
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, message: "RESEND_API_KEY isn't set in Vercel." };
  const o = { ...SAMPLE_ORDER, name: "Liam", email: to };
  const res = await resend(key, {
    from: s?.from || "The Lucky Mat <onboarding@resend.dev>",
    to: [to],
    reply_to: replyTo(),
    subject: `[Test] ${CONFIRM_SUBJECT}`,
    html: confirmHtml(o),
    text: confirmText(o),
  });
  if (!res.ok) return { ok: false, message: `Resend said no (${res.status}): ${(await res.text()).slice(0, 200)}` };
  return { ok: true, message: `Test sent to ${to}. Check your inbox.` };
}
