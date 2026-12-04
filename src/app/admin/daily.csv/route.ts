import { dailyHistory } from "@/lib/daily";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await dailyHistory();
  const cols = ["day", "waitlist_people", "waitlist_slots", "waitlist_new", "news_ok", "tickets_paid", "tickets_cents"] as const;
  const body = [cols.join(","), ...rows.map((r) => cols.map((c) => r[c]).join(","))].join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="daily.csv"',
    },
  });
}
