"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/meta-pixel";

// Admin is ours, and unsubscribe links carry the person's email in the address.
const SKIP = ["/admin", "/unsubscribe"];

export default function MetaPixel() {
  const path = usePathname();
  useEffect(() => {
    if (!SKIP.some((p) => path.startsWith(p))) track("PageView");
  }, [path]);
  return null;
}
