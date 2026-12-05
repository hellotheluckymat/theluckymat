"use client";

import { useEffect } from "react";
import { SOURCE_COOKIE, SOURCE_DAYS } from "@/lib/attribution";

// Remembers which tracked link (utm_*) or outside site brought someone here, so the
// waitlist and ticket forms can record it. Last tracked link wins; a plain referral
// only fills in when nothing is saved yet. First-party cookie, 30 days, nothing sent anywhere.
export default function Attribution() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const p = url.searchParams;
    const has = document.cookie.split("; ").some((c) => c.startsWith(`${SOURCE_COOKIE}=`));
    let ref: string | null = null;
    try {
      const r = document.referrer ? new URL(document.referrer).hostname : "";
      ref = r && r !== url.hostname ? r : null;
    } catch {
      ref = null;
    }
    const utm = p.get("utm_source");
    if (!utm && (has || !ref)) return;
    const value = {
      s: utm,
      m: utm ? p.get("utm_medium") : null,
      c: utm ? p.get("utm_campaign") : null,
      t: utm ? p.get("utm_content") : null,
      r: ref,
      l: url.pathname,
    };
    const max = SOURCE_DAYS * 24 * 60 * 60;
    document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${max}; Path=/; SameSite=Lax; Secure`;
  }, []);
  return null;
}
