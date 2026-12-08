import type { Metadata } from "next";
import { roster, type RosterRow } from "@/lib/bookings";
import { NYE } from "@/lib/nye";
import { heardLabel } from "@/lib/attribution";
import { nyeByHeard, nyeByLink, nyeByPostcode, nyeRoster, waitlist, type SourceCount } from "@/lib/nye-db";
import { longDate, PARK_CAPACITY } from "@/lib/park";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bookings", robots: { index: false, follow: false } };

export default async function Admin() {
  const [rows, wait, nye, byLink, byHeard, byPostcode] = await Promise.all([
    roster(),
    waitlist(),
    nyeRoster(),
    nyeByLink(),
    nyeByHeard(),
    nyeByPostcode(),
  ]);
  const nyeSold = nye.reduce((n, r) => n + r.qty, 0);
  const nyeCents = nye.reduce((n, r) => n + (r.paid_cents ?? r.amount_cents), 0);
  const nyeCoded = nye.filter((r) => r.promo_code).length;
  const wantTickets = wait.reduce((n, r) => n + r.tickets, 0);
  const byDate = new Map<string, RosterRow[]>();
  for (const r of rows) byDate.set(r.class_date, [...(byDate.get(r.class_date) ?? []), r]);
  const totalCents = rows.reduce((n, r) => n + r.amount_cents, 0);

  return (
    <section className="wrap" style={{ paddingTop: 40 }}>
      <p className="label">Admin · {NYE.title}</p>
      <h1 className="display" style={{ fontSize: "clamp(40px,6vw,64px)", marginTop: 12 }}>NYE</h1>
      <p className="mono" style={{ marginTop: 12 }}>
        {nyeSold} / {NYE.capacity} tickets sold · ${(nyeCents / 100).toFixed(0)} taken · {nyeCoded} orders used a code
      </p>
      <p className="mono" style={{ marginTop: 4 }}>
        {wait.length} on the waitlist · {wantTickets} tickets wanted
      </p>
      <p style={{ marginTop: 12, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <a className="btn" href="/admin/email">Email the waitlist</a>
        <a className="btn" href="/admin/reminder">Remind the waitlist</a>
        <a className="btn ghost" href="/admin/confirmations">Booking confirmations</a>
        <a className="btn ghost" href="/admin/nye-waitlist.csv">Waitlist CSV</a>
        <a className="btn ghost" href="/admin/nye-tickets.csv">Tickets CSV</a>
        <a className="btn ghost" href="/admin/daily.csv">Daily numbers CSV</a>
        <a className="btn ghost" href="/admin/rundown">Send today&apos;s rundown</a>
      </p>

      {(wait.length > 0 || nye.length > 0) && (
        <div className={s.day}>
          <div className={s.dayHead}>
            <h2 className="display">Where they came from</h2>
          </div>
          <Counts title="Tracked link" rows={byLink} />
          <Counts title="They told us" rows={byHeard.map((r) => ({ ...r, channel: heardLabel(r.channel) }))} />
          {byPostcode.length > 0 && <Counts title="Postcode" rows={byPostcode} />}
        </div>
      )}

      {nye.length > 0 && (
        <div className={s.day}>
          <div className={s.dayHead}>
            <h2 className="display">Tickets</h2>
          </div>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Qty</th>
                  <th>With</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Paid</th>
                  <th>Code</th>
                  <th>Booked</th>
                </tr>
              </thead>
              <tbody>
                {nye.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td className="mono">{r.qty}</td>
                    <td>{r.guests ?? ""}</td>
                    <td className="mono">{r.phone ? <a href={`tel:${r.phone}`}>{r.phone}</a> : ""}</td>
                    <td><a href={`mailto:${r.email}`}>{r.email}</a></td>
                    <td className="mono">${((r.paid_cents ?? r.amount_cents) / 100).toFixed(0)}</td>
                    <td className="mono">{r.promo_code ?? ""}</td>
                    <td className="mono">{r.paid_at ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {wait.length > 0 && (
        <div className={s.day}>
          <div className={s.dayHead}>
            <h2 className="display">Waitlist</h2>
            <span className="mono">{wait.length} people</span>
          </div>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Wants</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Instagram</th>
                  <th>News</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {wait.map((r) => (
                  <tr key={r.email}>
                    <td>{r.name}</td>
                    <td className="mono">{r.tickets}</td>
                    <td className="mono">{r.phone ? <a href={`tel:${r.phone}`}>{r.phone}</a> : ""}</td>
                    <td><a href={`mailto:${r.email}`}>{r.email}</a></td>
                    <td>{r.instagram ? <a href={`https://instagram.com/${r.instagram}`}>@{r.instagram}</a> : ""}</td>
                    <td className="mono">{r.news_ok ? "yes" : ""}</td>
                    <td className="mono">{r.joined}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="label" style={{ marginTop: 64 }}>Admin · Pilates in the Park</p>
      <h2 className="display" style={{ fontSize: "clamp(40px,6vw,64px)", marginTop: 12 }}>Who&apos;s coming</h2>
      <p className="mono" style={{ marginTop: 12 }}>
        {rows.length} bookings · ${(totalCents / 100).toFixed(0)} taken
      </p>

      {byDate.size === 0 && <p style={{ marginTop: 32 }}>No bookings yet.</p>}

      {[...byDate.entries()].map(([date, list]) => {
        const mats = list.reduce((n, r) => n + r.spots, 0);
        return (
          <div key={date} className={s.day}>
            <div className={s.dayHead}>
              <h2 className="display">{longDate(date)}</h2>
              <span className="mono">
                {mats} / {PARK_CAPACITY} mats
              </span>
            </div>
            <div className={s.scroll}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Mate</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Paid</th>
                    <th>Booked</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td>{r.mate_name ?? ""}</td>
                      <td className="mono">{r.phone ? <a href={`tel:${r.phone}`}>{r.phone}</a> : ""}</td>
                      <td>
                        <a href={`mailto:${r.email}`}>{r.email}</a>
                      </td>
                      <td className="mono">
                        ${(r.amount_cents / 100).toFixed(0)}
                        {r.status === "credited" ? " credit" : ""}
                      </td>
                      <td className="mono">{r.paid_at ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Counts({ title, rows }: { title: string; rows: SourceCount[] }) {
  return (
    <div className={s.scroll} style={{ marginTop: 16 }}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>{title}</th>
            <th>Waitlist</th>
            <th>Tickets paid</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.channel}>
              <td>{r.channel}</td>
              <td className="mono">{r.waitlist}</td>
              <td className="mono">{r.tickets}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
