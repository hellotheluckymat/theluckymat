"use client";

import { useActionState } from "react";
import { checkStripe, sendMissing, sendTest, type SendState } from "./actions";
import s from "../admin.module.css";

export default function Forms({ testTo, toGo, canSend }: { testTo: string; toGo: number; canSend: boolean }) {
  const [test, testAction, testing] = useActionState<SendState, FormData>(sendTest, {});
  const [all, allAction, sending] = useActionState<SendState, FormData>(sendMissing, {});
  const [chk, chkAction, checking] = useActionState<SendState, FormData>(checkStripe, {});

  return (
    <>
      <form action={chkAction} className={s.sendBox}>
        <h2 className="display">Check Stripe for missed payments</h2>
        <p>
          Finds anyone who paid but isn&apos;t showing as booked, books them in and sends their confirmation. Safe to tap any
          time. It also runs every morning at 9.
        </p>
        <button className="btn ghost" disabled={checking}>{checking ? "Checking" : "Check Stripe now"}</button>
        {chk.message && <p className={chk.ok ? s.ok : s.bad}>{chk.message}</p>}
      </form>

      <form action={testAction} className={s.sendBox}>
        <h2 className="display">1. Send a test to yourself</h2>
        <input name="to" type="email" defaultValue={testTo} placeholder="you@example.com" required />
        <button className="btn ghost" disabled={testing}>{testing ? "Sending" : "Send test"}</button>
        {test.message && <p className={test.ok ? s.ok : s.bad}>{test.message}</p>}
      </form>

      <form action={allAction} className={s.sendBox}>
        <h2 className="display">2. Catch up everyone who&apos;s paid</h2>
        {toGo === 0 ? (
          <p>Everyone who&apos;s paid has their confirmation. New buyers get theirs automatically.</p>
        ) : !canSend ? (
          <p className={s.bad}>Locked until WAITLIST_FROM is set in Vercel.</p>
        ) : (
          <>
            <p>
              {toGo} paid {toGo === 1 ? "order hasn't" : "orders haven't"} had a confirmation yet. Each order only ever
              gets one. Type SEND to confirm.
            </p>
            <input name="confirm" autoComplete="off" placeholder="SEND" />
            <button className="btn" disabled={sending}>{sending ? "Sending" : `Email ${toGo} now`}</button>
          </>
        )}
        {all.message && <p className={all.ok ? s.ok : s.bad}>{all.message}</p>}
      </form>
    </>
  );
}
