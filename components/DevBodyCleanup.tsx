"use client";

import { useEffect } from "react";

export default function DevBodyCleanup() {
  useEffect(() => {
    let toRemove: string[] = [];
    try {
      // Remove common extension-injected attributes that cause hydration
      // mismatches (e.g., Grammarly). This runs only on the client after
      // hydration and is intended for development convenience only.
      const attrs = Array.from(document.body.attributes || []);
      toRemove = attrs
        .map((a) => a.name)
        .filter((name) => /^(data-gr|data-new-gr|data-grammarly|data-gr-ext-installed)/i.test(name));

      if (toRemove.length > 0) {
        toRemove.forEach((name) => document.body.removeAttribute(name));
        console.info("DevBodyCleanup: removed extension attributes:", toRemove);
      }
    } catch (e) {
      // If an error occurs early, log it along with any attributes we may have collected
      console.info("DevBodyCleanup: removed extension attributes:", toRemove);
      console.error('DevBodyCleanup error', e);
    }
  }, []);

  return null;
}

