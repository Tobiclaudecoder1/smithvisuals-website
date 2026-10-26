import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SetupForm } from "@/components/core/setup-form";
import { AuthBrand } from "@/components/site/auth-brand";
import { completeSetup } from "@/lib/auth/setup";
import { announceSetupKey, installNeedsSetup } from "@/lib/auth/setup-key";

export const metadata = {
  title: "Installation einrichten",
  robots: { index: false, follow: false },
};

/**
 * Der Bootstrap einer Installation ohne Administrator.
 *
 * Bewusst OHNE Suspense: das Gate unten muss ENTSCHEIDEN, bevor irgendetwas
 * rausgeht. Hinter einer Suspense-Grenze sind die Header längst verschickt,
 * `redirect()` wird dann zur Client-Navigation in einer 200-Antwort — die Seite
 * antwortete damit auch einer eingerichteten Installation noch mit Titel und
 * Rumpf, statt schlicht weg zu sein. Nachgemessen, nicht hergeleitet; dieselbe
 * Falle wie beim Modul-Gate in app/(admin)/layout.tsx.
 *
 * Zu streamen gibt es hier ohnehin nichts: zwei kurze Abfragen, dann ein
 * Formular.
 */
export default async function Page() {
  await connection();

  // Sobald es einen Admin gibt, ist diese Seite zu — und zwar wortlos: /admin
  // schickt Unangemeldete weiter zum Login. Wer hier landet, soll nicht auch
  // noch erfahren, dass es hier mal etwas zu holen gab.
  if (!(await installNeedsSetup())) {
    redirect("/admin");
  }

  // Legt bei Bedarf einen Schlüssel an und schreibt ihn ins Log — nur wenn er
  // WIRKLICH neu ist, sonst wäre jeder anonyme Seitenaufruf eine Log-Zeile.
  // Der Schlüssel selbst verlässt den Server nicht, nur seine Frist.
  const setup = await announceSetupKey({ onlyWhenCreated: true });

  async function handleSetup(
    key: string,
    email: string,
    password: string,
  ): Promise<{ error: string | null }> {
    "use server";
    // Absichtlich ohne Admin-Guard: es GIBT hier noch keinen Admin. Autorisiert
    // wird über den Setup-Schlüssel, und zwar vollständig in `completeSetup()`
    // — inklusive der Prüfung, ob die Installation überhaupt noch offen ist.
    return completeSetup({ key, email, password });
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <AuthBrand />
        <SetupForm
          onSetup={handleSetup}
          keyExpiresAt={setup?.expiresAt.toISOString() ?? null}
        />
      </div>
    </div>
  );
}
