/**
 * Eigene Datei, weil die Admin-UI (`"use client"`) diese Werte braucht:
 * `lookup.ts` importiert den node-postgres-Client, und der lässt sich nicht
 * ins Browser-Bundle bündeln (`Can't resolve 'net'/'fs'/'dns'`).
 */
export const REDIRECT_STATUS_CODES = [301, 302, 307, 308] as const;
export type RedirectStatusCode = (typeof REDIRECT_STATUS_CODES)[number];
