import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { optOut, optoutValid } from "@/lib/waitlist-email";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

async function confirm(form: FormData) {
  "use server";
  const e = String(form.get("e") ?? "").toLowerCase();
  const t = String(form.get("t") ?? "");
  if (!optoutValid(e, t)) redirect("/unsubscribe?bad=1");
  await optOut(e);
  redirect("/unsubscribe?done=1");
}

export default async function Unsubscribe({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; t?: string; done?: string; bad?: string }>;
}) {
  const { e = "", t = "", done, bad } = await searchParams;
  const valid = optoutValid(e.toLowerCase(), t);

  return (
    <section className="wrap" style={{ paddingTop: 60, paddingBottom: 80, maxWidth: 640 }}>
      <p className="label">Emails</p>
      {done ? (
        <>
          <h1 className="display" style={{ marginTop: 12 }}>You&apos;re off the list</h1>
          <p style={{ marginTop: 16 }}>We won&apos;t email you again. Any tickets you&apos;ve bought still stand.</p>
        </>
      ) : bad || !valid ? (
        <>
          <h1 className="display" style={{ marginTop: 12 }}>That link didn&apos;t work</h1>
          <p style={{ marginTop: 16 }}>Use the unsubscribe link in your email, or DM us on Instagram and we&apos;ll take you off.</p>
        </>
      ) : (
        <form action={confirm}>
          <h1 className="display" style={{ marginTop: 12 }}>Stop our emails</h1>
          <p style={{ marginTop: 16 }}>We&apos;ll stop emailing {e}.</p>
          <input type="hidden" name="e" value={e} />
          <input type="hidden" name="t" value={t} />
          <button className="btn" style={{ marginTop: 20 }}>Unsubscribe</button>
        </form>
      )}
    </section>
  );
}
