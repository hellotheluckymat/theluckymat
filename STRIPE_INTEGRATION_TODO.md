# Stripe embedded form: what's left

NYE ticket checkout can now pay inside our own `/nye` page (Stripe's embedded form, Checkout Session `ui_mode: "form"`) instead of sending buyers to Stripe's hosted page.

It is **off until `STRIPE_PUBLISHABLE_KEY` is set in Vercel**. Without that variable the site keeps using the hosted Stripe page exactly as before. To switch back at any time, delete the variable and redeploy.

## Values to Replace

None. The existing call already had real values for every `sample_only` parameter:

| Field | Value in our code |
|-------|-------------------|
| mode | `payment` (one-off tickets) |
| return_url | `https://<request host>/nye/booked?t=<ticket id>` (reused from the old `success_url`; that page looks the session up by ticket id, so `{CHECKOUT_SESSION_ID}` isn't needed) |
| line_items | `price_data` built from `NYE.priceDollars` in `src/lib/nye.ts` (no Price IDs needed) |

## Configured Parameters

These come from Checkout Studio and are set only when the embedded form is on.

**Files containing these parameters:**
- [src/app/nye/actions.ts](src/app/nye/actions.ts)

| Parameter | Value |
|-----------|-------|
| ui_mode | form |
| billing_address_collection | auto |
| phone_number_collection | `{ enabled: false }` |
| automatic_tax | `{ enabled: false }` |
| submit_type | auto |
| integration_identifier | custom_embedded_web_0001 |

`payment_method_collection` (`always`) is left out on purpose: it only applies to subscriptions.

Removed from the embedded call (still used on the hosted fallback): `success_url` (`/nye/booked?t=<id>`), `cancel_url` (`/nye/cancelled?t=<id>`).

Kept as they were: `mode`, `currency`, `line_items`, `customer_email`, `client_reference_id`, `metadata`, `payment_intent_data.metadata`, `expires_at` (30 min), and either `discounts` (code typed on our form) or `allow_promotion_codes: true` (no code typed). These two are never sent together, so the API conflict between them doesn't arise.

Not changed: park checkout (`src/app/park/actions.ts`). Park booking isn't announced yet; switch it later the same way.

## Appearance

Studio's appearance used Stripe blue `#0570de` and near-black text. The brand has neither, so `src/app/nye/PayForm.tsx` uses brand tokens from `src/lib/brand.ts`: heritage red primary, chocolate text, cream background, square corners, Archivo.

## Setup

1. Stripe dashboard → Developers → API keys → copy the **live publishable key** (`pk_live_...`).
2. Vercel → project → Settings → Environment Variables → add `STRIPE_PUBLISHABLE_KEY` = that key (Production).
3. Redeploy production.
4. Stripe dashboard → Settings → Payment methods → Payment method domains → add `theluckymat.com` (needed for Apple Pay and Google Pay in the embedded form).

No new npm packages. The installed `stripe` SDK (23.1.0) already pins API version `2026-10-28.endive`, which is after `2026-03-25.dahlia`. The restricted key's existing **Checkout Sessions Write** permission covers `ui_mode: "form"`; the publishable key needs no permissions.

## New files

- `src/app/nye/PayForm.tsx`: loads Stripe.js from `https://js.stripe.com/endive/stripe.js`, runs `initCheckoutFormSdk`, mounts the form, wires `confirm`.
- `STRIPE_INTEGRATION_TODO.md`: this file.

## How it works

1. Buyer fills our ticket form (warning, "I agree", health tick, waitlist check before 5pm, code check).
2. Server action holds the mats (same advisory lock and 30-mat cap), creates the Checkout Session and returns its `client_secret` instead of redirecting.
3. Our form is replaced by Stripe's embedded form on `/nye`. Codes can still go on our form or in Stripe's form.
4. On pay, Stripe redirects to `/nye/booked?t=<id>`, which checks Stripe directly and marks the order paid. The webhook (`checkout.session.completed`, `.expired`, `.async_payment_succeeded`, `.async_payment_failed`) is unchanged.
5. "Change your details" goes to `/nye/cancelled?t=<id>`, which frees the hold. A buyer who just leaves releases their mats when the session expires after 30 minutes, as before.

## Testing

Not tested end to end: the cloud build machine can't reach Stripe or theluckymat.com. Before relying on it:

1. Use a Vercel preview deploy with **test** keys (`sk_test_`/`pk_test_`) and card `4242 4242 4242 4242`, any future date, any CVC. `4000 0025 0000 3155` tests 3D Secure, `4000 0000 0000 9995` a decline.
2. Check: code prefilled from `/nye?code=...` comes off, a code typed in Stripe's form comes off, the order shows paid in `/admin`, the webhook delivers in Stripe's dashboard.
3. Then one real live purchase and refund.

## Next steps

- Switch park checkout the same way once park is announced.

## Resources

- https://support.stripe.com
- https://docs.stripe.com/mcp
- https://docs.stripe.com/checkout/form/quickstart
