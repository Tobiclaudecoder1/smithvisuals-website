"use client";

import { useSyncExternalStore } from "react";
import { COOKIE_CONSENT_KEY, type CookieConsent } from "./types";

// Single source of truth for "what did the visitor agree to". The banner writes
// here, every consent-gated feature (analytics tracker, injected scripts) reads
// here. `version` lets in-tab writes force a re-read, since `storage` events
// only fire in *other* tabs.
let version = 0;
const listeners = new Set<() => void>();

export function subscribeConsent(onChange: () => void): () => void {
  listeners.add(onChange);
  if (typeof window !== "undefined") window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    if (typeof window !== "undefined") window.removeEventListener("storage", onChange);
  };
}

function notify() {
  version++;
  listeners.forEach((l) => l());
}

export function readConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CookieConsent;
    return Array.isArray(parsed?.accepted) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeConsent(accepted: string[]) {
  const consent: CookieConsent = { timestamp: Date.now(), accepted };
  window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
  notify();
}

export function clearConsent() {
  window.localStorage.removeItem(COOKIE_CONSENT_KEY);
  notify();
}

/** Has a decision been recorded at all (regardless of what was accepted)? */
export function hasDecided(): boolean {
  return readConsent() !== null;
}

export function hasCategoryConsent(categoryId: string): boolean {
  return readConsent()?.accepted.includes(categoryId) ?? false;
}

/**
 * Reactive consent check. Server snapshot is `false` so nothing consent-gated
 * runs during SSR/first render — fail closed, no hydration mismatch.
 */
export function useCategoryConsent(categoryId: string): boolean {
  return useSyncExternalStore(
    subscribeConsent,
    () => (void version, hasCategoryConsent(categoryId)),
    () => false,
  );
}

export function useHasDecided(): boolean {
  return useSyncExternalStore(
    subscribeConsent,
    () => (void version, hasDecided()),
    () => false,
  );
}
