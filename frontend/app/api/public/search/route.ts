import { NextResponse } from "next/server";
import { searchSite } from "@/lib/search/repository";
import { rateLimitGuard } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  // Anonym, und jede Anfrage ist eine Volltextsuche ueber mehrere Tabellen.
  // Die Zeilenzahl deckelt searchSite() selbst (MAX_LIMIT), die Frequenz nicht —
  // ohne diese Grenze ist der Endpunkt eine Schleife gegen die Datenbank.
  // Grosszuegig bemessen: eine echte Suchmaske tippt mehrfach hintereinander.
  const limited = await rateLimitGuard({
    route: "public/search",
    maxAttempts: 60,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: request.headers,
    message: "Zu viele Suchanfragen",
  });
  if (limited) return limited;

  const params = new URL(request.url).searchParams;
  const q = params.get("q") ?? "";
  const limitParam = Number(params.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined;

  try {
    // searchSite() filtert selbst auf status = 'published' — das ist die
    // Autorisierungsgrenze dieser Route.
    const results = await searchSite(q, { limit });
    return NextResponse.json({ ok: true, data: results });
  } catch (err: unknown) {
    // Detail ins Log, feste Meldung nach außen — die Message kann SQL-Text
    // und Spaltennamen tragen.
    console.error("[public/search] search failed:", err);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
