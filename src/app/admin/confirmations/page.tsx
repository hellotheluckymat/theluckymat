import type { Metadata } from "next";
import { CONFIRM_SUBJECT, SAMPLE_ORDER, confirmStatus, confirmText } from "@/lib/nye-confirm";
import Forms from "./Forms";
import s from "../admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking confirmations", robots: { index: false, follow: false } };

export default async function Confirmations() {
  const st = await confirmStatus();
  const testTo = (process.env.REPORT_EMAIL ?? "").split(",")[0].trim();

  return (
    <section className="wrap" style={{ paddingTop: 40, paddingBottom: 60 }}>
      <p className="label">
        <a href="/admin">Admin</a> · NYE tickets
      </p>
      <h1 className="display" style={{ fontSize: "clamp(40px,6vw,64px)", marginTop: 12 }}>Booking confirmations</h1>
      <p className="mono" style={{ marginTop: 12 }}>
        {st.paid} paid orders · {st.sent} confirmed by email · {st.toGo} to go
      </p>
      <p style={{ marginTop: 8 }}>New buyers get this automatically the moment they pay.</p>

      <Forms testTo={testTo} toGo={st.toGo} canSend={st.canSend} />

      <div className={s.day}>
        <div className={s.dayHead}>
          <h2 className="display">What they get</h2>
        </div>
        <p className="mono" style={{ marginTop: 12 }}>Subject: {CONFIRM_SUBJECT}</p>
        <pre className={s.preview}>{confirmText(SAMPLE_ORDER)}</pre>
      </div>
    </section>
  );
}
