import type { NextConfig } from "next";

// Short links for bios and stories. Each one lands on /nye with tracking attached, so
// /admin can show which link brought people in. Temporary (307) so we can repoint them
// after NYE without breaking anyone's bio.
const SHORT_LINKS: Record<string, string> = {
  "/lucky": "utm_source=ig-luckymat&utm_medium=bio&utm_campaign=nye",
  "/maddi": "utm_source=ig-maddi&utm_medium=bio&utm_campaign=nye",
  "/lucky-story": "utm_source=ig-luckymat&utm_medium=story&utm_campaign=nye",
  "/maddi-story": "utm_source=ig-maddi&utm_medium=story&utm_campaign=nye",
  "/tiktok": "utm_source=tiktok&utm_medium=bio&utm_campaign=nye",
};

const nextConfig: NextConfig = {
  async redirects() {
    return Object.entries(SHORT_LINKS).map(([source, utm]) => ({
      source,
      destination: `/nye?${utm}`,
      permanent: false,
    }));
  },
};

export default nextConfig;
