import type { Metadata } from "next";
import { BUSINESS, businessLine, contactWords } from "@/lib/business";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <section className="wrap" style={{ paddingTop: 48, maxWidth: 760 }}>
      <p className="label">The Lucky Mat</p>
      <h1 className="display" style={{ fontSize: "clamp(40px,7vw,72px)", marginTop: 12 }}>Privacy</h1>
      <div style={{ marginTop: 24, display: "grid", gap: 14 }}>
        <p>We keep this simple. Here&apos;s what we collect and what we do with it.</p>
        <p className="label">Who we are</p>
        <p>
          {businessLine()}. {BUSINESS.name} is a small Melbourne business. We follow the Australian Privacy Principles
          as our standard for handling your details.
        </p>
        <p className="label">What we collect</p>
        <p>
          Your name, email, mobile and, if you give it, your Instagram handle. When you book, we also keep what you
          booked, what you paid and the names of anyone you bring. Card details go straight to Stripe. We never see or
          store them. The health tick box at checkout is a yes or no. We don&apos;t ask for or keep any health details
          on the site.
        </p>
        <p>
          We also ask where you found us and, if you give it, your postcode. One small cookie remembers which link
          brought you to the site, for 30 days. It stays on this site and isn&apos;t shared with anyone. We don&apos;t
          use ad pixels, tracking scripts or third party analytics.
        </p>
        <p className="label">Why</p>
        <p>
          To hold your spot, send you class details and changes, and run the class safely. If you join a waitlist, we
          email and text you about that event. We only send club news if you ticked the box for it. Where you found
          us, your postcode and the link you came from tell us which posts and places work, so we spend less on ads
          that don&apos;t.
        </p>
        <p className="label">Who sees it</p>
        <p>
          The Lucky Mat team, plus the services that run the site: Stripe (payments), Neon (our database), Vercel
          (hosting) and Resend (email). These services store data outside Australia, including in the United States
          and Japan. We never sell your details.
        </p>
        <p className="label">How long we keep it</p>
        <p>
          We keep booking and payment records for as long as tax law asks (usually five years). Waitlist details are
          kept until you ask us to delete them.
        </p>
        <p className="label">Your choices</p>
        <p>
          Every marketing email has a link to unsubscribe, and we stop within five working days. To see, fix or delete
          what we hold about you, or to make a complaint, {contactWords()} and we&apos;ll sort it within 30 days. If
          you&apos;re not happy with our answer, you can contact the Office of the Australian Information Commissioner
          at oaic.gov.au.
        </p>
        <p className="label">Updated</p>
        <p>14 December 2026</p>
      </div>
    </section>
  );
}
