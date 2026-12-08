"use client";

import { useActionState } from "react";
import { sendMissing, sendTest, type SendState } from "./actions";
import s from "../admin.module.css";

export default function Forms({ testTo, toGo, canSend }: { testTo: string; toGo: number; canSend: boolean }) {
  const [test, testAction, testing] = useActionState<SendState, FormData>(sendTest, {});
  const [all, allAction, sending] = useActionState<SendState, FormData>(sendMissing, {});

  return (
    <>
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
