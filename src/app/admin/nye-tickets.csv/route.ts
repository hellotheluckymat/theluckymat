import { nyeRoster } from "@/lib/nye-db";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything; stop spreadsheet formula injection from typed-in names.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  const rows = await nyeRoster();
  const cols = ["name", "email", "phone", "qty", "guests", "paid_cents", "discount_cents", "promo_code", "heard", "postcode", "utm_source", "utm_medium", "utm_campaign", "utm_content", "referrer", "paid_at"] as const;
  const body = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="nye-tickets.csv"',
    },
  });
}
