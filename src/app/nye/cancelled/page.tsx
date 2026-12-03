import type { Metadata } from "next";
import Link from "next/link";
import { getNyeOrder, markNyeCancelled } from "@/lib/nye-db";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "No worries", robots: { index: false } };

const UUID = /^[0-9a-f-]{36}$/i;

// Back from Stripe without paying: free the held tickets straight away.
export default async function NyeCancelled({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  if (t && UUID.test(t)) {
    const order = await getNyeOrder(t);
    if (order?.status === "pending") {
      try {
        if (order.stripe_session_id) await stripe().checkout.sessions.expire(order.stripe_session_id);
      } catch {
        // already expired or completed; the webhook has the final say
      }
      await markNyeCancelled(t);
    }
  }
  return (
    <section className="wrap" style={{ paddingTop: 56 }}>
      <h1 className="display" style={{ fontSize: "clamp(40px,7vw,72px)" }}>No worries</h1>
      <p style={{ marginTop: 16 }}>Nothing was charged. Grab your ticket whenever you&apos;re ready.</p>
      <p style={{ marginTop: 24 }}>
        <Link className="btn" href="/nye">Try again</Link>
      </p>
    </section>
  );
}
