import type { Metadata } from "next";
import Link from "next/link";
import { NYE, NYE_CODE_TERMS, RECREATIONAL_WARNING } from "@/lib/nye";
import { businessLine, contactWords } from "@/lib/business";

export const metadata: Metadata = { title: "NYE ticket terms" };

export default function NyeTerms() {
  return (
    <section className="wrap" style={{ paddingTop: 48, maxWidth: 760 }}>
      <p className="label">{NYE.title} · {NYE.dateLabel}</p>
      <h1 className="display" style={{ fontSize: "clamp(40px,7vw,72px)", marginTop: 12 }}>Ticket terms</h1>
      <ol style={{ marginTop: 24, paddingLeft: 20, display: "grid", gap: 10 }}>
        <li>Your ticket covers one person for one 45 minute mat Pilates class with Maddi on {NYE.dateLabel}, plus coffee or matcha and a gift bag after, at the time and place shown on the event page and in your confirmation.</li>
        <li>The price shown is the full price you pay. We&apos;re not registered for GST, so nothing is added at checkout.</li>
        <li>Classes are for adults, 18 and over.</li>
        <li>Arrive 10 minutes early. Late arrivals may miss the warm up.</li>
        <li>Can&apos;t make it? Tickets can be passed to a mate. Email us their name before the day so we have them on the list.</li>
        <li>If we cancel or make a major change (date, time or place), you choose a full refund or a credit for another class. Your rights under the Australian Consumer Law always apply.</li>
        <li>If the weather turns, we&apos;ll tell you by text the night before whether we&apos;re moving, going ahead or cancelling. A cancellation means a refund or credit, your pick.</li>
        <li>Tell Maddi about any injury, pregnancy or condition before class. Move within your limits.</li>
        <li>Discount codes: {NYE_CODE_TERMS}</li>
        <li>Questions, changes or a problem with your booking? {contactWords().replace(/^./, (c) => c.toUpperCase())}.</li>
      </ol>
      <p style={{ marginTop: 24, fontSize: 14 }}>These tickets are sold by {businessLine()}.</p>
      {RECREATIONAL_WARNING && (
        <div style={{ marginTop: 32, whiteSpace: "pre-wrap", fontSize: 14, border: "2px solid var(--chocolate)", padding: 16 }}>
          {RECREATIONAL_WARNING}
        </div>
      )}
      <p style={{ marginTop: 32 }}>
        <Link className="btn ghost" href="/nye">Back to the event</Link>
      </p>
    </section>
  );
}
