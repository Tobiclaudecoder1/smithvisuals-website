"use server";

import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  normalizeLocale,
} from "./config";

/**
 * Persist the visitor's language choice. Called from the LanguageSwitcher.
 * The client refreshes the route afterwards so server components re-render
 * with the new cookie.
 */
export async function setLocale(value: string): Promise<void> {
  const locale = normalizeLocale(value);
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
}
