import type { MetadataRoute } from "next";

const pages = ["", "/nye", "/nye/terms", "/park", "/hens", "/corporate", "/brands", "/private", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: `https://theluckymat.com${p}` }));
}
