"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { NYE, nyeSalePhase, nyeSalesClosed, nyeTicketsReady, nyeWaitlistOpen, nyeWhen } from "@/lib/nye";
import { attachNyeSession, holdNyeTickets, joinWaitlist, markNyeCancelled, onWaitlist } from "@/lib/nye-db";
import { SOURCE_COOKIE, cleanHeard, cleanPostcode, parseSource } from "@/lib/attribution";
import { stripe } from "@/lib/stripe";

// clientSecret and ticketId come back when the embedded Stripe form is on (STRIPE_PUBLISHABLE_KEY set).
export type FormState = { error?: string; ok?: boolean; clientSecret?: string; ticketId?: string };

const clean = (v: FormDataEntryValue | null, max = 120) => String(v ?? "").trim().slice(0, max);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

async function source() {
  return parseSource((await cookies()).get(SOURCE_COOKIE)?.value);
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function joinNyeWaitlist(_prev: FormState, form: FormData): Promise<FormState> {
  if (!nyeWaitlistOpen()) return { error: "The waitlist isn't open yet. Check back soon." };
  // Bots fill every field, people never see this one.
  if (clean(form.get("company"))) return { ok: true };

  const name = clean(form.get("name"));
  const email = clean(form.get("email")).toLowerCase();
  const phone = clean(form.get("phone"), 30);
  const instagram = clean(form.get("instagram"), 40).replace(/^@+/, "") || null;
  const tickets = Math.min(NYE.maxPerOrder, Math.max(1, Number(form.get("tickets")) || 1));
  const newsOk = form.get("news") === "yes";
  const heard = cleanHeard(form.get("heard"));
  const postcode = cleanPostcode(form.get("postcode"));

  if (!name || !isEmail(email) || !phone) return { error: "We need your name, email and mobile." };
  if (!heard) return { error: "Tell us where you found us." };

  try {
    await joinWaitlist({ name, email, phone, instagram, tickets, newsOk, heard, postcode, source: await source() });
  } catch (e) {
    console.error("waitlist join failed", e);
    return { error: "Something went wrong on our end. Try again in a minute." };
  }
  return { ok: true };
}

async function findPromo(code: string): Promise<Stripe.PromotionCode | null> {
  const list = await stripe().promotionCodes.list({ code, active: true, limit: 1 });
  return list.data[0] ?? null;
}

export async function startNyeCheckout(_prev: FormState, form: FormData): Promise<FormState> {
  const phase = nyeSalePhase();
  if (!nyeTicketsReady() || phase === "before" || nyeSalesClosed() || NYE.priceDollars === null)
    return { error: "Tickets aren't on sale right now." };

  const qty = Math.min(NYE.maxPerOrder, Math.max(1, Number(form.get("qty")) || 1));
  const name = clean(form.get("name"));
  const email = clean(form.get("email")).toLowerCase();
  const phone = clean(form.get("phone"), 30);
  const guests = qty > 1 ? clean(form.get("guests"), 300) || null : null;
  const code = clean(form.get("code"), 40).toUpperCase();
  const heard = cleanHeard(form.get("heard"));
  const postcode = cleanPostcode(form.get("postcode"));

  if (!name || !isEmail(email) || !phone) return { error: "We need your name, email and mobile." };
  if (form.get("health") !== "yes") return { error: "Tick the health check to book." };
  if (form.get("terms") !== "yes") return { error: "Tick to agree to the ticket terms." };
  if (phase === "waitlist" && !(await onWaitlist(email)))
    return { error: "Until 5pm tickets are for the waitlist. Use the email you joined with, or come back at 5pm." };

  // A code typed on our form is checked here, so a typo shows before Stripe. No code means
  // the Stripe page still offers its own "Add promotion code" box.
  let promo: Stripe.PromotionCode | null = null;
  if (code) {
    try {
      promo = await findPromo(code);
    } catch (e) {
      console.error("promo lookup failed", e);
    }
    if (!promo) return { error: `The code ${code} isn't working. Check it, or leave it blank.` };
  }

  const unitCents = NYE.priceDollars * 100;
  const id = await holdNyeTickets({
    qty,
    amountCents: unitCents * qty,
    name,
    email,
    phone,
    guests,
    heard,
    postcode,
    source: await source(),
  });
  if (!id) return { error: qty > 1 ? "Not enough tickets left for that many. Try fewer." : "Sold out." };

  const base = await origin();
  const place = NYE.place ? ` · ${NYE.place}` : "";
  // With STRIPE_PUBLISHABLE_KEY set, payment happens in Stripe's embedded form on /nye.
  // Without it, buyers go to Stripe's hosted page as before (delete the key to switch back).
  const embedded = Boolean(process.env.STRIPE_PUBLISHABLE_KEY);
  let url: string | null = null;
  let clientSecret: string | null = null;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      currency: "aud",
      line_items: [
        {
          quantity: qty,
          price_data: {
            currency: "aud",
            unit_amount: unitCents,
            product_data: { name: `${NYE.title} · NYE ticket`, description: `${nyeWhen()}${place} · mat Pilates with Maddi` },
          },
        },
      ],
      ...(promo ? { discounts: [{ promotion_code: promo.id }] } : { allow_promotion_codes: true }),
      customer_email: email,
      client_reference_id: id,
      metadata: { nye_ticket_id: id, qty: String(qty), promo: promo?.code ?? "" },
      payment_intent_data: { metadata: { nye_ticket_id: id } },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      ...(embedded
        ? {
            ui_mode: "form" as const,
            billing_address_collection: "auto" as const,
            phone_number_collection: { enabled: false },
            automatic_tax: { enabled: false },
            submit_type: "auto" as const,
            integration_identifier: "custom_embedded_web_0001",
            return_url: `${base}/nye/booked?t=${id}`,
          }
        : {
            success_url: `${base}/nye/booked?t=${id}`,
            cancel_url: `${base}/nye/cancelled?t=${id}`,
          }),
    });
    await attachNyeSession(id, session.id);
    url = session.url;
    clientSecret = session.client_secret;
  } catch (e) {
    console.error("nye checkout create failed", e);
    await markNyeCancelled(id);
    return { error: "Payments are having a moment. Try again in a minute." };
  }
  if (embedded && clientSecret) return { clientSecret, ticketId: id };
  if (!url) return { error: "Payments are having a moment. Try again in a minute." };
  redirect(url);
}
