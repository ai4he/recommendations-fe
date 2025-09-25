"use client";

import { useEffect } from "react";

export default function DevBodyCleanup() {
  useEffect(() => {
    try {
      // Remove common extension-injected attributes that cause hydration
      // mismatches (e.g., Grammarly). This runs only on the client after
      // hydration and is intended for development convenience only.
      const attrs = Array.from(document.body.attributes || []);
      const toRemove = attrs
        .map((a) => a.name)
        .filter((name) => /^(data-gr|data-new-gr|data-grammarly|data-gr-ext-installed)/i.test(name));

      if (toRemove.length > 0) {
        toRemove.forEach((name) => document.body.removeAttribute(name));
        // eslint-disable-next-line no-console
        console.info("DevBodyCleanup: removed extension attributes:", toRemove);
      }
    } catch (e) {
      // swallow errors silently — this helper is purely opt-in dev convenience
    }
  }, []);

  return null;
}
