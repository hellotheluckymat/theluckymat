// Thu 31 Dec 2026 "Sweat out the year": our first class.
// Waitlist opens Fri 4 Dec. Tickets drop Mon 7 Dec: 9am to the waitlist only, 5pm to everyone.
// Sales also need price and the recreational warning filled in below, plus DATABASE_URL and
// STRIPE_SECRET_KEY. Set NYE_TICKETS_PAUSED=1 in Vercel to stop sales at any time.
// Not GST registered, so never show "+ GST".

export const NYE = {
  iso: "2026-12-31",
  title: "Sweat out the year",
  dateLabel: "Thu 31 Dec",
  // Fill these in when they're locked. Tickets stay closed while price is null.
  time: "11am to 12:30pm" as string | null,
  place: "Little Ginger, 4/10 Akuna Dr, Williamstown North" as string | null, // Liam 16 Dec
  placeMapUrl:
    "https://www.google.com/maps/search/?api=1&query=Little+Ginger+4%2F10+Akuna+Dr+Williamstown+North+VIC+3016" as string | null,
  priceDollars: 40 as number | null, // Liam 3 Dec: $40 incl. class, coffee or matcha, gift bag ($20 with the waitlist code)
  capacity: 30,
  // What joining the waitlist gets you. Shown on /nye.
  waitlistPerk: "Tickets drop Mon 7 Dec: 9am for the waitlist, 5pm for everyone else. The waitlist also gets a code for half price.",
  maxPerOrder: 4,
};

// Terms for the 50% code, shown beside the code box and on /nye/terms.
// Match these to the promotion code settings in Stripe (max redemptions, expiry).
export const NYE_CODE_TERMS =
  "50% off NYE Sweat out the year tickets only. One code per order. Ends when tickets sell out or at 11:59pm Wed 30 Dec, whichever comes first. Can't be swapped for cash or used on other classes.";

// Victoria's prescribed recreational services warning, shown before payment.
// Paste it word for word from consumer.vic.gov.au (search "recreational businesses wording").
// Tickets stay closed while this is empty, so we never take money without it.
// Supplied by Liam 5 Dec 2026, from Consumer Affairs Victoria. Do not edit the wording.
export const RECREATIONAL_WARNING = "Supplier: The Lucky Mat\n\nIf you sign this form, you will be agreeing that your rights to sue the supplier under the Australian Consumer Law and Fair Trading Act 2012 are excluded, restricted or modified in the way set out in this form, if you are killed or injured because the services provided were not in accordance with the statutory guarantees outlined below.\n\nUnder the Australian Consumer Law (Victoria), several statutory guarantees apply to the supply of certain goods and services. These guarantees mean that the supplier named on this form is required to ensure that the recreational services it supplies to you-\n\nare rendered with due care and skill; and\nare reasonably fit for any purpose which you, either expressly or by implication, make known to the supplier; and\nmight reasonably be expected to achieve any result you have made known to the supplier.\nUnder section 22 of the Australian Consumer Law and Fair Trading Act 2012, the exclusion of these statutory guarantees is brought to your attention by this form.\n\nNOTE: The change to your rights, as set out in this form, does not apply if your death or injury is due to gross negligence on the supplier's part. Gross negligence, in relation to an act or omission, means doing the act or omitting to do an act with reckless disregard, with or without consciousness, for the consequences of the act or omission. See regulation 5 of the Australian Consumer Law and Fair Trading Regulations 2012 and section 22(3)(b) of the Australian Consumer Law and Fair Trading Act 2012.";

// Melbourne time (AEDT, UTC+11).
export const NYE_WAITLIST_SALE = new Date("2026-12-07T09:00:00+11:00");
export const NYE_PUBLIC_SALE = new Date("2026-12-07T17:00:00+11:00");
export const NYE_DROP_LABEL = "Mon 7 Dec · 9am waitlist · 5pm everyone";

export type NyeSalePhase = "before" | "waitlist" | "public";
export const nyeSalePhase = (now = new Date()): NyeSalePhase =>
  now < NYE_WAITLIST_SALE ? "before" : now < NYE_PUBLIC_SALE ? "waitlist" : "public";

// Everything needed to take money is in place (time windows are checked separately).
export const nyeTicketsReady = () =>
  NYE.priceDollars !== null &&
  RECREATIONAL_WARNING.trim() !== "" &&
  process.env.NYE_TICKETS_PAUSED !== "1" &&
  Boolean(process.env.DATABASE_URL && process.env.STRIPE_SECRET_KEY);

export const nyeWaitlistOpen = () => Boolean(process.env.DATABASE_URL);

// Ticket sales close when class starts at 11am Melbourne time.
export const nyeSalesClosed = (now = new Date()) => new Date(`${NYE.iso}T11:00:00+11:00`) < now;

// One line for emails: where it is, or a promise to share it.
export const nyePlaceLine = () =>
  NYE.place ? `At ${NYE.place}.` : "We'll share location details closer to the event.";

export const nyeWhen = () => [NYE.dateLabel, NYE.time].filter(Boolean).join(" · ");
