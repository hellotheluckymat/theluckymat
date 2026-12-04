import { collectDaily, melbourneNow, rundownText, sendRundown } from "@/lib/daily";

export const dynamic = "force-dynamic";

// Behind the /admin password. Shows today's rundown and emails it now (a test of the 9am email).
export async function GET() {
  const stats = await collectDaily(melbourneNow().day);
  const mail = await sendRundown(stats);
  const note = mail.sent ? "Emailed just now." : `Not emailed: ${mail.why}`;
  return new Response(`${note}\n\n${rundownText(stats)}`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
