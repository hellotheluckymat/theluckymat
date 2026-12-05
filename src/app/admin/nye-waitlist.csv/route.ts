import { waitlist } from "@/lib/nye-db";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything; stop spreadsheet formula injection from typed-in names.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  const rows = await waitlist();
  const cols = ["name", "email", "phone", "instagram", "tickets", "news_ok", "heard", "postcode", "utm_source", "utm_medium", "utm_campaign", "utm_content", "referrer", "joined"] as const;
  const body = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="nye-waitlist.csv"',
    },
  });
}
