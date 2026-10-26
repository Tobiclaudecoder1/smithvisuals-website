import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { user as authUser } from "@/lib/db/schema";
import { auth } from "@/lib/auth/auth";
import {
  SETUP_KEY_HEADER,
  consumeSetupKey,
  hasAdmin,
  verifySetupKey,
} from "@/lib/auth/setup-key";
import { tarpit } from "@/lib/security/rate-limit";

/**
 * Der Bootstrap selbst: aus einem gültigen Setup-Schlüssel wird der erste
 * Administrator. Liegt getrennt von `setup-key.ts`, weil es `lib/auth/auth.ts`
 * importiert — und auth.ts seinerseits `verifySetupKey` braucht. Zwei Dateien
 * statt eines Zyklus.
 */

/**
 * Rate-Limit für Schlüsselversuche: NUR Tarpit, bewusst ohne harte Sperre.
 *
 * Ein harter Zähler auf einem globalen Bucket wäre hier ein Denial of Service,
 * den man dem Betreiber in die Hand drückt: wer /setup zuspammt, hält die
 * Installation dauerhaft uneinrichtbar. Zu bremsen ist ohnehin nichts — der
 * Schlüssel hat ~117 Bit, Raten ist keine Angriffsfläche. Der Tarpit deckelt
 * die Schreibrate auf die `rate_limits`-Tabelle und kostet den echten
 * Betreiber, der sich zweimal vertippt, nichts.
 */
const SETUP_TARPIT = {
  bucket: "setup:global",
  route: "setup/complete",
  softLimit: 5,
  windowSeconds: 3600,
  maxDelayMs: 5000,
};

export type SetupResult = { error: string | null };

/**
 * Setzt `role = admin`, aber nur solange die Installation keinen hat. Die
 * Bedingung steht in der WHERE-Klausel, wird also atomar mit dem Update
 * ausgewertet — zwei gleichzeitige Setups mit demselben Schlüssel können nicht
 * beide durchkommen.
 */
async function promoteToAdmin(userId: string): Promise<boolean> {
  const promoted = await db
    .update(authUser)
    .set({ role: "admin", emailVerified: true })
    .where(
      and(
        eq(authUser.id, userId),
        sql`not exists (select 1 from ${authUser} u where u.role = 'admin')`,
      ),
    )
    .returning({ id: authUser.id });

  return promoted.length > 0;
}

/**
 * Legt den ersten Administrator an (oder stuft ein vorhandenes Konto hoch und
 * setzt dessen Passwort zurück — dasselbe idempotente Verhalten wie
 * `pnpm create:admin`, damit /setup auch die Wiederherstellung einer
 * Installation abdeckt, deren einziger Admin verloren ging).
 *
 * Öffentlich erreichbar und das mit Absicht: die Autorisierung ist der
 * Schlüssel, nicht eine Session. Deshalb ist jede Prüfung hier serverseitig und
 * hängt an nichts, was der Aufrufer sonst noch mitschickt.
 */
export async function completeSetup(input: {
  key: string;
  email: string;
  password: string;
}): Promise<SetupResult> {
  // 1. Gibt es schon einen Admin, ist dieser Endpunkt schlicht zu. Vor dem
  //    Tarpit, damit die eingerichtete Installation hier gar nichts mehr tut.
  if (await hasAdmin()) {
    return { error: "Diese Installation ist bereits eingerichtet." };
  }

  await tarpit(SETUP_TARPIT);

  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    return { error: "E-Mail-Adresse und Passwort sind erforderlich." };
  }
  if (password.length < 8) {
    return { error: "Das Passwort muss mindestens 8 Zeichen lang sein." };
  }

  if (!(await verifySetupKey(input.key))) {
    return {
      error:
        "Der Setup-Schlüssel ist ungültig oder abgelaufen. Der aktuelle Schlüssel steht im Server-Log.",
    };
  }

  const [existing] = await db
    .select({ id: authUser.id })
    .from(authUser)
    .where(sql`lower(${authUser.email}) = ${email}`)
    .limit(1);

  let userId: string;

  if (existing) {
    // Wiederherstellungsfall: das Konto gibt es, der Admin fehlt. Passwort neu
    // setzen, weil sonst genau der ausgesperrt bliebe, der den Schlüssel hat.
    const ctx = await auth.$context;
    await ctx.internalAdapter.updatePassword(
      existing.id,
      await ctx.password.hash(password),
    );
    userId = existing.id;
  } else {
    try {
      // Der Header weist diesen Sign-up gegenüber dem before-Hook in auth.ts
      // als Bootstrap aus — geprüft wird dort derselbe Schlüssel, nicht ein
      // Vertrauensvorschuss. Das ist nötig, weil `registrationDisabled` und die
      // Sign-up-Budgets sonst auch den Bootstrap treffen würden.
      const created = await auth.api.signUpEmail({
        body: { email, password, name: email },
        headers: new Headers({ [SETUP_KEY_HEADER]: input.key }),
      });
      userId = created.user.id;
    } catch (error) {
      return {
        error:
          error instanceof Error
            ? error.message
            : "Das Administrator-Konto konnte nicht angelegt werden.",
      };
    }
  }

  if (!(await promoteToAdmin(userId))) {
    return {
      error:
        "Die Installation wurde zwischenzeitlich von jemand anderem eingerichtet.",
    };
  }

  // Erst jetzt verbrauchen: ein fehlgeschlagener Versuch darf den Schlüssel
  // nicht entwerten.
  await consumeSetupKey();
  console.info(`[setup] ${email} is now the install admin`);

  return { error: null };
}
