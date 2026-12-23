"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { startNyeCheckout, type FormState } from "./actions";
import FoundUs from "./FoundUs";
import { track } from "@/lib/meta-pixel";
import s from "./nye.module.css";

export default function TicketForm({
  price,
  max,
  code,
  codeTerms,
  warning,
}: {
  price: number;
  max: number;
  code: string;
  codeTerms: string;
  warning: string;
}) {
  const [qty, setQty] = useState(1);
  const [state, action, pending] = useActionState<FormState, FormData>(startNyeCheckout, {});
  const v = state.values ?? {};
  const errRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.url) {
      track("InitiateCheckout", { currency: "AUD", content_name: "NYE ticket" });
      window.location.assign(state.url);
    } else if (state.error) errRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  return (
    <form action={action} className={s.form}>
      <input type="hidden" name="qty" value={qty} />

      <fieldset className={s.options}>
        <legend className="label">How many tickets</legend>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className={qty === n ? s.on : s.opt}
            onClick={() => setQty(n)}
            aria-pressed={qty === n}
          >
            {n}
          </button>
        ))}
      </fieldset>

      <p className="label">You</p>
      <label className={s.field}>
        Name
        <input name="name" defaultValue={v.name} required autoComplete="name" maxLength={120} />
      </label>
      <label className={s.field}>
        Email
        <input name="email" type="email" defaultValue={v.email} required autoComplete="email" maxLength={120} />
      </label>
      <label className={s.field}>
        Mobile
        <input name="phone" type="tel" defaultValue={v.phone} required autoComplete="tel" maxLength={30} />
      </label>
      {qty > 1 && (
        <label className={s.field}>
          Who&apos;s coming with you (names)
          <textarea name="guests" defaultValue={v.guests} maxLength={300} />
        </label>
      )}
      <FoundUs required={false} />
      <label className={`${s.field} ${s.code}`}>
        Code (optional)
        <input name="code" defaultValue={v.code ?? code} autoCapitalize="characters" autoComplete="off" maxLength={40} />
      </label>
      <p className={s.small}>{codeTerms}</p>

      <label className={s.check}>
        <input type="checkbox" name="health" value="yes" required />
        <span>
          {qty > 1 ? "We're" : "I'm"} well enough to exercise, and we&apos;ll tell Maddi about any injury, pregnancy or
          condition before class.
        </span>
      </label>

      <div className={s.warning}>{warning}</div>
      <label className={s.check}>
        <input type="checkbox" name="terms" value="yes" required />
        <span>
          I&apos;ve read the warning above and agree to the{" "}
          <Link href="/nye/terms" target="_blank">
            ticket terms
          </Link>
          .
        </span>
      </label>

      {state.error && (
        <p className={s.error} role="alert" ref={errRef}>
          {state.error}
        </p>
      )}

      <button className="btn" type="submit" disabled={pending || Boolean(state.url)}>
        {pending || state.url ? "One sec" : `Pay $${price * qty}`}
      </button>
      <p className={s.small}>Full price, nothing added. Got a code? It comes off on the payment page.</p>
    </form>
  );
}
