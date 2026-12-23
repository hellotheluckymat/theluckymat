// Meta (Facebook and Instagram) pixel. The ID is public, it shows in every page that loads it.
// Empty means off: nothing loads and nothing is sent.
export const META_PIXEL_ID = "1943448159979179";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

function load(): Fbq {
  if (window.fbq) return window.fbq;
  const f = ((...args: unknown[]) => {
    if (f.callMethod) f.callMethod(...args);
    else f.queue.push(args);
  }) as Fbq;
  f.queue = [];
  f.push = f;
  f.loaded = true;
  f.version = "2.0";
  window.fbq = window._fbq = f;
  const el = document.createElement("script");
  el.async = true;
  el.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(el);
  // Off: Meta's automatic button-click and form tracking. Our forms ask about health,
  // so only the events we name below are sent.
  f("set", "autoConfig", false, META_PIXEL_ID);
  f("init", META_PIXEL_ID);
  return f;
}

export function track(event: string, data: Record<string, unknown> = {}, eventID?: string) {
  if (!META_PIXEL_ID) return;
  const fbq = load();
  fbq("track", event, data, ...(eventID ? [{ eventID }] : []));
}
