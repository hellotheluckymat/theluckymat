"use client";

import { useActionState } from "react";
import { sendAll, sendTest, type SendState } from "./actions";
import s from "../admin.module.css";

export default function SendForms({ testTo, left, canSend }: { testTo: string; left: number; canSend: boolean }) {
  const [test, testAction, testing] = useActionState<SendState, FormData>(sendTest, {});
  const [all, allAction, sending] = useActionState<SendState, FormData>(sendAll, {});

  return (
    <>
      <form action={testAction} className={s.sendBox}>
        <h2 className="display">1. Send a test to yourself</h2>
        <input name="to" type="email" defaultValue={testTo} placeholder="you@example.com" required />
        <button className="btn ghost" disabled={testing}>{testing ? "Sending" : "Send test"}</button>
        {test.message && <p className={test.ok ? s.ok : s.bad}>{test.message}</p>}
      </form>

      <form action={allAction} className={s.sendBox}>
        <h2 className="display">2. Send to the waitlist</h2>
        {left === 0 ? (
          <p>Everyone on the waitlist already has the code. New sign-ups will show here.</p>
        ) : !canSend ? (
          <p className={s.bad}>
            Locked until theluckymat.com is verified in Resend and WAITLIST_FROM is set in Vercel.
          </p>
        ) : (
          <>
            <p>
              Goes to {left} {left === 1 ? "person" : "people"} who haven&apos;t had it yet. Each address only ever gets
              it once. Type SEND to confirm.
            </p>
            <input name="confirm" autoComplete="off" placeholder="SEND" />
            <button className="btn" disabled={sending}>{sending ? "Sending" : `Email ${left} now`}</button>
          </>
        )}
        {all.message && <p className={all.ok ? s.ok : s.bad}>{all.message}</p>}
      </form>
    </>
  );
}
