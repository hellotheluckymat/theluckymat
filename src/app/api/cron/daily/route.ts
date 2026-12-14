import { catchMissedPayments } from "@/lib/nye-settle";
import { alreadyEmailed, collectDaily, markEmailed, melbourneNow, sendRundown } from "@/lib/daily";

export const dynamic = "force-dynamic";

// Vercel Cron calls this at 22:00 and 23:00 UTC (vercel.json). Whichever lands on 9am in
// Melbourne does the work, so it stays 9am through daylight saving. ?force=1 runs it now.
// Vercel sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return new Response("Unauthorised", { status: 401 });

  const force = new URL(req.url).searchParams.get("force") === "1";
  const { day, hour } = melbourneNow();
  if (!force && hour !== 9) return Response.json({ skipped: `Melbourne hour is ${hour}` });

  // Book anyone whose payment the webhook missed, before counting.
  try {
    const caught = await catchMissedPayments();
    if (caught.recovered) console.log("daily: recovered missed NYE payments", caught);
  } catch (e) {
    console.error("daily: catchMissedPayments failed", e);
  }

  const stats = await collectDaily(day);
  if (!force && (await alreadyEmailed(day))) return Response.json({ collected: day, emailed: "already" });
  const mail = await sendRundown(stats);
  if (mail.sent) await markEmailed(day);
  else console.error("daily rundown not sent:", mail.why);
  return Response.json({ collected: day, emailed: mail.sent, why: mail.why || undefined });
}
