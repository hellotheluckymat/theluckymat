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
  place: null as string | null, // e.g. "Altona foreshore"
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
export const RECREATIONAL_WARNING = "";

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

export const nyeWhen = () => [NYE.dateLabel, NYE.time].filter(Boolean).join(" · ");
