"use client";

import { useActionState } from "react";
import { sendAll, sendTest, type SendState } from "./actions";
import s from "../admin.module.css";

export default function Forms({ testTo, toGo, canSend }: { testTo: string; toGo: number; canSend: boolean }) {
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
        <h2 className="display">2. Remind everyone who hasn&apos;t booked</h2>
        {toGo === 0 ? (
          <p>Nobody left to remind. Everyone on the waitlist has booked, unsubscribed or already had it.</p>
        ) : !canSend ? (
          <p className={s.bad}>Locked until WAITLIST_FROM is set in Vercel.</p>
        ) : (
          <>
            <p>
              Goes to {toGo} {toGo === 1 ? "person" : "people"} on the waitlist with no paid ticket. Each address only
              gets this round once. Type SEND to confirm.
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
