import "server-only";
import type Stripe from "stripe";
import { sendNyeConfirmation } from "./nye-confirm";
import { sql, ready } from "./db";
import { markNyeCancelled, markNyePaid } from "./nye-db";
import { stripe } from "./stripe";

export const sessionIsPaid = (s: Stripe.Checkout.Session) =>
  s.payment_status === "paid" || s.payment_status === "no_payment_required";

// Records a paid NYE order with what was actually charged and which code was used.
export async function settleNyeSession(s: Stripe.Checkout.Session) {
  const id = s.metadata?.nye_ticket_id;
  if (!id || !sessionIsPaid(s)) return;
  let code = s.metadata?.promo || null;
  const promo = s.discounts?.[0]?.promotion_code;
  if (!code && promo) {
    try {
      code = typeof promo === "string" ? (await stripe().promotionCodes.retrieve(promo)).code : promo.code;
    } catch {
      code = typeof promo === "string" ? promo : null;
    }
  }
  await markNyePaid(id, s.id, s.amount_total ?? null, s.total_details?.amount_discount ?? 0, code);
  // Booking confirmation email. Never let an email problem fail the payment.
  try {
    const r = await sendNyeConfirmation(id);
    if (!r.ok) console.error("nye confirmation not sent", id, r.message);
  } catch (e) {
    console.error("nye confirmation failed", id, e);
  }
}

// Safety net for when the Stripe webhook doesn't reach us and the buyer closed the tab before
// /nye/booked loaded. Asks Stripe about every order still pending, records the paid ones (which
// also sends their confirmation) and frees the ones whose checkout expired unpaid.
export async function catchMissedPayments(): Promise<{ checked: number; recovered: number; freed: number; errors: number }> {
  await ready();
  const rows = (await sql()`
    SELECT id, stripe_session_id FROM nye_tickets
    WHERE status = 'pending' AND stripe_session_id IS NOT NULL
    ORDER BY created_at DESC LIMIT 200`) as { id: string; stripe_session_id: string }[];
  let recovered = 0, freed = 0, errors = 0;
  for (const r of rows) {
    try {
      const s = await stripe().checkout.sessions.retrieve(r.stripe_session_id);
      if (sessionIsPaid(s)) {
        await settleNyeSession(s);
        recovered++;
      } else if (s.status === "expired") {
        await markNyeCancelled(r.id);
        freed++;
      }
    } catch (e) {
      errors++;
      console.error("catchMissedPayments", r.id, e);
    }
  }
  return { checked: rows.length, recovered, freed, errors };
}
