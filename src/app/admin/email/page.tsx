import type { Metadata } from "next";
import { NYE_CODE, NYE_EMAIL_SUBJECT, codeEmailStatus, codeEmailText, waitlistFrom } from "@/lib/waitlist-email";
import SendForms from "./SendForms";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Email the waitlist", robots: { index: false, follow: false } };

export default async function EmailWaitlist() {
  const st = await codeEmailStatus();
  const left = Math.max(0, st.total - st.sent - st.opted_out);
  const from = waitlistFrom();
  const canSend = Boolean(process.env.RESEND_API_KEY && from && !from.includes("resend.dev"));
  const testTo = (process.env.REPORT_EMAIL ?? "").split(",")[0].trim();

  return (
    <section className="wrap" style={{ paddingTop: 40, paddingBottom: 60 }}>
      <p className="label">
        <a href="/admin">Admin</a> · NYE code {NYE_CODE}
      </p>
      <h1 className="display" style={{ fontSize: "clamp(40px,6vw,64px)", marginTop: 12 }}>Email the waitlist</h1>
      <p className="mono" style={{ marginTop: 12 }}>
        {st.total} on the waitlist · {st.sent} already emailed · {st.opted_out} unsubscribed · {left} to go
      </p>
      <p className="mono" style={{ marginTop: 4 }}>From: {from || "not set (WAITLIST_FROM)"}</p>

      <SendForms testTo={testTo} left={left} canSend={canSend} />

      <div className={s.day}>
        <div className={s.dayHead}>
          <h2 className="display">What they get</h2>
        </div>
        <p className="mono" style={{ marginTop: 12 }}>Subject: {NYE_EMAIL_SUBJECT}</p>
        <pre className={s.preview}>{codeEmailText("Sam", "sam@example.com")}</pre>
      </div>
    </section>
  );
}
