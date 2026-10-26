export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME?.trim() || "NextCMS";

// Die Basis-URL steht bewusst NICHT hier, sondern in lib/site-url.ts: sie wird
// zur Laufzeit aus der Server-Env oder dem Request-Host bestimmt und braucht
// dafür `next/headers`. Diese Datei importieren auch Client-Komponenten (wegen
// SITE_NAME), dort wäre `next/headers` ein Build-Fehler.
