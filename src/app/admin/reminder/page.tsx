import type { Metadata } from "next";
import { REMINDER_SUBJECT, reminderStatus, reminderText } from "@/lib/nye-reminder";
import Forms from "./Forms";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Remind the waitlist", robots: { index: false, follow: false } };

export default async function Reminder() {
  const st = await reminderStatus();
  const testTo = (process.env.REPORT_EMAIL ?? "").split(",")[0].trim();

  return (
    <section className="wrap" style={{ paddingTop: 40, paddingBottom: 60 }}>
      <p className="label">
        <a href="/admin">Admin</a> · NYE waitlist
      </p>
      <h1 className="display" style={{ fontSize: "clamp(40px,6vw,64px)", marginTop: 12 }}>Remind the waitlist</h1>
      <p className="mono" style={{ marginTop: 12 }}>
        {st.total} on the waitlist · {st.booked} already booked · {st.opted_out} unsubscribed · {st.sent} already
        reminded · {st.toGo} to go
      </p>

      <Forms testTo={testTo} toGo={st.toGo} canSend={st.canSend} />

      <div className={s.day}>
        <div className={s.dayHead}>
          <h2 className="display">What they get</h2>
        </div>
        <p className="mono" style={{ marginTop: 12 }}>Subject: {REMINDER_SUBJECT}</p>
        <pre className={s.preview}>{reminderText("Sam", "sam@example.com")}</pre>
      </div>
    </section>
  );
}
