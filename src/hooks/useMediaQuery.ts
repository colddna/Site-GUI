"use client";

import { useSyncExternalStore } from "react";

/**
 * True when the CSS media query matches. Updates when the window is resized.
 * During server rendering it returns `serverValue` (desktop by default).
 */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
