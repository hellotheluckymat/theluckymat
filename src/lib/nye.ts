// Thu 31 Dec 2026 "Sweat out the year": our first class.
// Waitlist opens Fri 4 Dec. Tickets go on sale once the details below are filled in
// and NYE_TICKETS_OPEN=1 is set in Vercel.
// Not GST registered, so never show "+ GST".

export const NYE = {
  iso: "2026-12-31",
  title: "Sweat out the year",
  dateLabel: "Thu 31 Dec",
  // Fill these in when they're locked. Tickets stay closed while price is null.
  time: null as string | null, // e.g. "9:00am"
  place: null as string | null, // e.g. "Altona foreshore"
  priceDollars: null as number | null, // e.g. 35
  capacity: 20,
  // What joining the waitlist gets you. Shown on /nye.
  waitlistPerk: "Tickets drop to the waitlist first, with a code for half price.",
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

export const nyeTicketsOpen = () =>
  NYE.priceDollars !== null &&
  RECREATIONAL_WARNING.trim() !== "" &&
  process.env.NYE_TICKETS_OPEN === "1" &&
  Boolean(process.env.DATABASE_URL && process.env.STRIPE_SECRET_KEY);

export const nyeWaitlistOpen = () => Boolean(process.env.DATABASE_URL);

// Ticket sales close when class starts (or at the end of the day if no time is set yet).
export const nyeSalesClosed = (now = new Date()) => new Date(`${NYE.iso}T23:59:59+11:00`) < now;

export const nyeWhen = () => [NYE.dateLabel, NYE.time].filter(Boolean).join(" · ");
