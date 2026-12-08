import "server-only";
import type Stripe from "stripe";
import { sendNyeConfirmation } from "./nye-confirm";
import { markNyePaid } from "./nye-db";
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
