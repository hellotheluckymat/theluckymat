import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <section className="wrap" style={{ paddingTop: 48, maxWidth: 760 }}>
      <p className="label">The Lucky Mat</p>
      <h1 className="display" style={{ fontSize: "clamp(40px,7vw,72px)", marginTop: 12 }}>Privacy</h1>
      <div style={{ marginTop: 24, display: "grid", gap: 14 }}>
        <p>We keep this simple. Here&apos;s what we collect and what we do with it.</p>
        <p className="label">What we collect</p>
        <p>
          Your name, email, mobile and, if you give it, your Instagram handle. When you book, we also keep what you
          booked, what you paid and the names of anyone you bring. Card details go straight to Stripe. We never see or
          store them.
        </p>
        <p>
          We also ask where you found us and, if you give it, your postcode. One small cookie remembers which link
          brought you to the site, for 30 days. It stays on this site and isn&apos;t shared with anyone.
        </p>
        <p>
          We also use the Meta pixel, a tool from the company behind Facebook and Instagram, to see which ads bring
          people in. It uses Meta&apos;s cookies and tells Meta which of our pages you visited, whether you started or
          finished a booking and what you paid, along with your IP address and browser details. We don&apos;t send Meta
          your name, email, mobile or health answers. You can change how Meta uses this in your Facebook or Instagram
          ad settings.
        </p>
        <p className="label">Why</p>
        <p>
          To hold your spot, send you class details and changes, and run the class safely. If you join a waitlist, we
          email and text you about that event. We only send club news if you ticked the box for it. Where you found us, your postcode and the link you
          came from tell us which posts and places work, so we spend less on ads that don&apos;t.
        </p>
        <p className="label">Who sees it</p>
        <p>
          The Lucky Mat team, plus the services that run the site: Stripe (payments), Neon (our database), Vercel
          (hosting), Resend (emails) and Meta (ad tracking, as above). Some of these store data outside Australia. We never sell your details.
        </p>
        <p className="label">Your choices</p>
        <p>
          Every email and text has a way to unsubscribe. To see, fix or delete what we hold about you, message us on
          Instagram or reply to any email from us and we&apos;ll sort it within 30 days.
        </p>
      </div>
    </section>
  );
}
