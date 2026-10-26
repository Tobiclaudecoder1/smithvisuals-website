/**
 * Läuft einmal beim Start des Servers (`next dev`, `next start`, Container).
 *
 * Einziger Zweck bisher: den Setup-Schlüssel ins Log schreiben, solange die
 * Installation keinen Administrator hat. Genau hier und nirgends sonst, weil
 * der Betreiber die Konsole beim ersten Start ohnehin vor sich hat — und weil
 * ein Schlüssel, den man erst durch einen HTTP-Aufruf zu sehen bekäme, kein
 * Geheimnis wäre.
 */
export async function register() {
  // Edge-Runtime hat weder pg noch node:crypto — dort gibt es nichts zu tun.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  try {
    const { announceSetupKey } = await import("@/lib/auth/setup-key");
    await announceSetupKey();
  } catch (error) {
    // Ein Server, der ohne erreichbare Datenbank hochfährt, soll starten und
    // seine Fehler an der Stelle zeigen, an der jemand sie anfasst — nicht hier
    // sterben.
    console.error(
      "[setup] startup check skipped:",
      error instanceof Error ? error.message : String(error),
    );
  }
}
