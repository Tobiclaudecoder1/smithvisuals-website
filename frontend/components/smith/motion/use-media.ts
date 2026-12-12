"use client";

import { useSyncExternalStore } from "react";

// Media-Query als externer Store: Server-Snapshot ist `fallback`, damit das
// SSR-Markup stabil bleibt; der Client folgt Änderungen (Drehen, Resize).
export function useMediaQuery(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}

/** Feiner Zeiger mit Hover (Maus/Trackpad) — Voraussetzung für Magnet & Spotlight. */
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";
export const LG_UP = "(min-width: 1024px)";
