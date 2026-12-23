// Where a sign-up came from. Two sources, kept side by side:
// 1. The tracked link they arrived on (utm_* params, saved by <Attribution /> in a first-party cookie).
// 2. What they told us ("Where did you find us?" on the forms).

export const SOURCE_COOKIE = "lm_src";
export const SOURCE_DAYS = 30;

export const HEARD = [
  ["ig-luckymat", "Instagram: The Lucky Mat"],
  ["ig-maddi", "Instagram: Move with Maddi"],
  ["meta-ad", "Instagram or Facebook ad"],
  ["tiktok", "TikTok"],
  ["mate", "A mate told me"],
  ["google", "Google"],
  ["other", "Somewhere else"],
] as const;

export type Heard = (typeof HEARD)[number][0];

export const heardLabel = (v: string | null) => HEARD.find(([k]) => k === v)?.[1] ?? v ?? "";

export type Source = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  referrer: string | null;
  landing: string | null;
};

export const NO_SOURCE: Source = {
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  utmContent: null,
  referrer: null,
  landing: null,
};

const tidy = (v: unknown, max = 80) => {
  if (typeof v !== "string") return null;
  const s = v.trim().slice(0, max);
  return s || null;
};

// Cookie holds short keys to stay small: s m c t r l.
export function parseSource(raw: string | undefined): Source {
  if (!raw) return NO_SOURCE;
  try {
    const o = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    return {
      utmSource: tidy(o.s),
      utmMedium: tidy(o.m),
      utmCampaign: tidy(o.c),
      utmContent: tidy(o.t),
      referrer: tidy(o.r),
      landing: tidy(o.l, 200),
    };
  } catch {
    return NO_SOURCE;
  }
}

export function cleanHeard(v: FormDataEntryValue | null): Heard | null {
  const s = String(v ?? "");
  return (HEARD.find(([k]) => k === s)?.[0] as Heard | undefined) ?? null;
}

// Australian postcodes are four digits.
export function cleanPostcode(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").replace(/\D/g, "");
  return /^\d{4}$/.test(s) ? s : null;
}
