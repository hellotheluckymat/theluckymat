import type { Metadata } from "next";
import Link from "next/link";
import { NYE, nyeWhen } from "@/lib/nye";
import { getNyeOrder } from "@/lib/nye-db";
import { sessionIsPaid, settleNyeSession } from "@/lib/nye-settle";
import { stripe } from "@/lib/stripe";
import TrackPurchase from "../../TrackPurchase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "You're in", robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function NyeBooked({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  let order = t && UUID.test(t) ? await getNyeOrder(t) : null;

  // The webhook can land a few seconds after the redirect, so check Stripe directly too.
  if (order && order.status === "pending" && order.stripe_session_id) {
    const session = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
    if (sessionIsPaid(session)) {
      await settleNyeSession(session);
      order = await getNyeOrder(order.id);
    }
  }

  if (!order || order.status !== "paid") {
    return (
      <section className="wrap" style={{ paddingTop: 56 }}>
        <h1 className="display" style={{ fontSize: "clamp(40px,7vw,72px)" }}>Nearly there</h1>
        <p style={{ marginTop: 16 }}>
          We haven&apos;t seen your payment land yet. Refresh in a moment, or <Link href="/nye">head back</Link>.
        </p>
      </section>
    );
  }

  const paid = order.paid_cents ?? order.amount_cents;
  return (
    <section className="wrap" style={{ paddingTop: 56 }}>
      <TrackPurchase id={order.id} cents={paid} qty={order.qty} name="NYE ticket" />
      <p className="label">{NYE.title} · New Year&apos;s Eve</p>
      <h1 className="display" style={{ fontSize: "clamp(48px,8vw,96px)", marginTop: 12 }}>You&apos;re in</h1>
      <p className="italic" style={{ fontSize: 30, color: "var(--red)", margin: "12px 0 0" }}>
        {nyeWhen()}
        {NYE.place ? ` · ${NYE.place}` : ""}
      </p>
      {NYE.placeMapUrl && (
        <p style={{ marginTop: 12 }}>
          <a href={NYE.placeMapUrl} target="_blank" rel="noopener noreferrer">Open in Maps</a>
        </p>
      )}
      <p style={{ marginTop: 20, maxWidth: "34em" }}>
        {order.qty > 1 ? `${order.qty} mats saved under your name.` : "One mat saved with your name on it."} We&apos;ll text
        you the details the week before. Bring water and a layer. Stripe has emailed your receipt.
      </p>
      <p className="mono" style={{ marginTop: 20 }}>Paid ${(paid / 100).toFixed(2).replace(/\.00$/, "")}</p>
      <p style={{ marginTop: 32 }}>
        <Link className="btn ghost" href="/">Back home</Link>
      </p>
    </section>
  );
}
