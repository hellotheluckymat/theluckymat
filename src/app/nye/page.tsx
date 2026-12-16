import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  NYE,
  NYE_CODE_TERMS,
  RECREATIONAL_WARNING,
  nyeSalePhase,
  nyeSalesClosed,
  nyeTicketsReady,
  nyeWaitlistOpen,
} from "@/lib/nye";
import { nyeTicketsLeft } from "@/lib/nye-db";
import TicketForm from "./TicketForm";
import WaitlistForm from "./WaitlistForm";
import s from "./nye.module.css";

export const metadata: Metadata = {
  title: "Sweat out the year · NYE",
  description:
    "New Year's Eve mat Pilates with Maddi. Our first ever class, Thu 31 Dec. Join the waitlist for first go at tickets.",
};

export const dynamic = "force-dynamic";

export default async function Nye({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const phase = nyeSalePhase();
  const selling = nyeTicketsReady() && phase !== "before" && !nyeSalesClosed();
  let left: number | null = null;
  if (selling) {
    try {
      left = await nyeTicketsLeft();
    } catch (e) {
      console.error("nye left lookup failed", e);
    }
  }
  const soldOut = selling && left === 0;
  const showTickets = selling && left !== null && left > 0;
  const waitlistOn = nyeWaitlistOpen() && !nyeSalesClosed();
  const prefill = (code ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40).toUpperCase();

  return (
    <>
      <section className={s.poster}>
        <div className="wrap">
          <p className="label">{NYE.dateLabel} · New Year&apos;s Eve</p>
          <h1><span>sweat out the year</span></h1>
          <p className={`italic ${s.sub}`}>our first ever class</p>
          <div className={s.sticker}>
            {showTickets && NYE.priceDollars !== null ? (
              <>
                <strong>${NYE.priceDollars}</strong>
                <span className="label">Tickets on sale</span>
              </>
            ) : soldOut ? (
              <strong>Sold out</strong>
            ) : (
              <>
                <strong>Waitlist</strong>
                <span className="label">Tickets Mon 7 Dec</span>
              </>
            )}
          </div>
        </div>
      </section>
      <div className={s.strip} />

      <section className={`wrap ${s.grid}`}>
        <div>
          {showTickets && NYE.priceDollars !== null && left !== null ? (
            <>
              <p className="label">Tickets</p>
              <h2 className="display">Grab your mat</h2>
              <p className={s.lede}>
                {phase === "waitlist"
                  ? "Waitlist only until 5pm. Use the email you joined with. "
                  : ""}
                Mats are limited. Once they&apos;re gone, they&apos;re gone.
              </p>
              <TicketForm
                price={NYE.priceDollars}
                max={Math.min(NYE.maxPerOrder, left)}
                code={prefill}
                codeTerms={NYE_CODE_TERMS}
                warning={RECREATIONAL_WARNING}
              />
            </>
          ) : waitlistOn ? (
            <>
              <p className="label">{soldOut ? "Sold out" : "Waitlist"}</p>
              <h2 className="display">{soldOut ? "Next in line" : "Get on the list"}</h2>
              <p className={s.lede}>
                {soldOut
                  ? "Every mat is taken. Leave your details and we'll text you if one comes free."
                  : `${NYE.waitlistPerk} Leave your details and we'll text and email you the second they're live.`}
              </p>
              <WaitlistForm max={NYE.maxPerOrder} />
            </>
          ) : (
            <>
              <p className="label">Waitlist</p>
              <h2 className="display">Back soon</h2>
              <p className={s.lede}>The waitlist opens shortly. Follow along on Instagram for the drop.</p>
            </>
          )}
        </div>

        <aside className={s.side}>
          <Image
            className={s.photo}
            src="/photos/maddi-jump-cream.jpg"
            alt="Maddi jumping mid air, arms up"
            width={900}
            height={1125}
            sizes="(max-width: 860px) 100vw, 40vw"
          />
          <p className="label">The night before the night</p>
          <h3>One last sweat for 2026</h3>
          <dl className={s.facts}>
            <dt>When</dt>
            <dd>{NYE.dateLabel}{NYE.time ? ` · ${NYE.time}` : " · time drops to the waitlist first"}</dd>
            <dt>Where</dt>
            <dd>
              {NYE.place ? (
                <>
                  {NYE.place} ·{" "}
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${NYE.place} VIC 3016`)}`} target="_blank" rel="noopener noreferrer">
                    Map
                  </a>{" "}
                  · free parking on site
                </>
              ) : (
                "To be announced. Waitlist hears first"
              )}
            </dd>
            <dt>Price</dt>
            <dd>${NYE.priceDollars} · class, coffee or matcha, gift bag</dd>
            <dt>Mats</dt>
            <dd>{NYE.capacity}, then it&apos;s sold out</dd>
          </dl>
          <ul>
            <li>11 to 11:45am: 45 minutes of mat Pilates with Maddi</li>
            <li>Then free coffee and matcha, and time to mingle</li>
            <li>Gift bags from our sponsors for every mat</li>
            <li>Bring a mate, bring water, wear something you can move in</li>
          </ul>
          <p className={s.club}>
            The Lucky Mat is a Pilates social club and event brand. No studio, just good places to move.{" "}
            <Link href="/nye/terms">Ticket terms</Link> · <Link href="/privacy">Privacy</Link>
          </p>
        </aside>
      </section>
    </>
  );
}
