"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCategoryConsent } from "@/lib/cookies/consent";

const VISITOR_KEY = "analytics:visitor-id";
const SESSION_KEY = "analytics:session-id";
/** Must match the cookie-banner category id (see DEFAULT_COOKIE_CATEGORIES). */
const ANALYTICS_CATEGORY = "analytics";

function generateId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${random}`;
}

function getOrCreateStorageId(storage: Storage, key: string, prefix: string) {
  const existing = storage.getItem(key);
  if (existing) return existing;

  const next = generateId(prefix);
  storage.setItem(key, next);
  return next;
}

function normalizePath(pathname: string | null, search: string) {
  const base = pathname && pathname.startsWith("/") ? pathname : "/";
  if (!search) return base;
  return `${base}?${search}`;
}

export default function DefaultRouteTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sentRef = useRef<string | null>(null);
  // No consent (or consent revoked) → nothing is sent and nothing is stored.
  // Server snapshot is `false`, so the first render never tracks either.
  const consented = useCategoryConsent(ANALYTICS_CATEGORY);

  // Revoked consent must not leave the visitor/session ids lying around.
  useEffect(() => {
    if (consented || typeof window === "undefined") return;
    window.localStorage.removeItem(VISITOR_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
    sentRef.current = null;
  }, [consented]);

  useEffect(() => {
    if (!consented) return;
    if (process.env.NODE_ENV === "development") return;
    if (typeof window === "undefined") return;

    const search = searchParams.toString();
    const routeKey = normalizePath(pathname, search);
    if (sentRef.current === routeKey) return;
    sentRef.current = routeKey;

    const visitorId = getOrCreateStorageId(window.localStorage, VISITOR_KEY, "v");
    const sessionId = getOrCreateStorageId(window.sessionStorage, SESSION_KEY, "s");
    const payload = {
      path: pathname ?? "/",
      query: search,
      routeGroup: "default",
      title: document.title,
      referrer: document.referrer || null,
      utm_source: searchParams.get("utm_source"),
      utm_medium: searchParams.get("utm_medium"),
      utm_campaign: searchParams.get("utm_campaign"),
      utm_term: searchParams.get("utm_term"),
      utm_content: searchParams.get("utm_content"),
      sessionId,
      visitorId,
    };

    void fetch("/api/public/analytics/pageview", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Track silently to avoid UX impact.
    });
  }, [consented, pathname, searchParams]);

  return null;
}
