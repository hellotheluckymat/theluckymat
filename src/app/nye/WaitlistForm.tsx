"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { joinNyeWaitlist, type FormState } from "./actions";
import FoundUs from "./FoundUs";
import s from "./nye.module.css";

export default function WaitlistForm({ max }: { max: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinNyeWaitlist, {});
  const [copied, setCopied] = useState(false);

  if (state.ok) {
    const share = async () => {
      const url = `${window.location.origin}/nye`;
      const text = "Sweat out the year with me. NYE mat Pilates with The Lucky Mat";
      if (navigator.share) {
        try {
          await navigator.share({ title: "Sweat out the year", text, url });
        } catch {
          // closed the share sheet
        }
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    };
    return (
      <div className={s.done} role="status">
        <h3>You&apos;re on the list</h3>
        <p>We&apos;ll text and email you the second tickets drop. Now find the mate you&apos;re bringing.</p>
        <button type="button" className="btn" onClick={share}>
          {copied ? "Link copied" : "Send it to a mate"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className={s.form}>
      <label className={s.field}>
        Name
        <input name="name" required autoComplete="name" maxLength={120} />
      </label>
      <label className={s.field}>
        Email
        <input name="email" type="email" required autoComplete="email" maxLength={120} />
      </label>
      <label className={s.field}>
        Mobile
        <input name="phone" type="tel" required autoComplete="tel" maxLength={30} />
      </label>
      <label className={s.field}>
        Instagram (optional)
        <input name="instagram" placeholder="@" autoCapitalize="none" maxLength={40} />
      </label>
      <label className={s.field}>
        How many tickets are you after?
        <select name="tickets" defaultValue="1">
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "Just me" : `${n}: me and ${n === 2 ? "a mate" : `${n - 1} mates`}`}
            </option>
          ))}
        </select>
      </label>
      <FoundUs required />
      <div className={s.hp} aria-hidden="true">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className={s.check}>
        <input type="checkbox" name="news" value="yes" />
        <span>Keep me in the club too. Early drops and new classes, nothing boring.</span>
      </label>

      {state.error && (
        <p className={s.error} role="alert">
          {state.error}
        </p>
      )}

      <button className="btn" type="submit" disabled={pending}>
        {pending ? "One sec" : "Join the waitlist"}
      </button>
      <p className={s.small}>
        By joining you agree to The Lucky Mat emailing and texting you about this event. Club news only if you ticked
        the box. Unsubscribe any time. <Link href="/privacy">Privacy policy</Link>
      </p>
    </form>
  );
}
