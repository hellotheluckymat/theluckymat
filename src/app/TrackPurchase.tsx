"use client";

import { useEffect } from "react";
import { track } from "@/lib/meta-pixel";

// Tells Meta about a paid order once per browser, so a refresh doesn't count it twice.
export default function TrackPurchase({ id, cents, qty, name }: { id: string; cents: number; qty: number; name: string }) {
  useEffect(() => {
    const key = `lm_px_${id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // Storage blocked: Meta still drops repeats with the same event ID.
    }
    track("Purchase", { value: cents / 100, currency: "AUD", num_items: qty, content_name: name }, id);
  }, [id, cents, qty, name]);
  return null;
}
