import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  drizzleDb?: NodePgDatabase<typeof schema>;
};

/**
 * Baut Pool und Drizzle-Instanz beim ERSTEN Zugriff, nicht beim Import.
 *
 * Vorher stand das auf Modulebene und warf ohne `DATABASE_URL` sofort. Damit
 * liess sich das Docker-Image nicht bauen: `.dockerignore` schliesst `.env*`
 * aus, `next build` sammelt aber Page-Daten und importiert dabei diese Datei —
 * der Build starb an `Missing DATABASE_URL`, obwohl er nie eine Datenbank
 * braucht. Ein Image pro Kunde entsteht zwangslaeufig ohne deren DB-Zugang.
 *
 * `new Pool()` verbindet ohnehin erst beim ersten Query, es geht hier also nur
 * darum, WANN die Pruefung zuschlaegt: jetzt beim ersten echten Zugriff, mit
 * derselben klaren Meldung — statt beim Import von irgendetwas.
 */
function getDb(): NodePgDatabase<typeof schema> {
  if (!globalForDb.drizzleDb) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error("Missing DATABASE_URL. Set it in .env (see .env.example).");
    }
    globalForDb.pgPool ??= new Pool({ connectionString });
    globalForDb.drizzleDb = drizzle(globalForDb.pgPool, { schema });
  }
  return globalForDb.drizzleDb;
}

/**
 * Proxy statt direkter Instanz, damit `db.select(...)` unveraendert weiter
 * funktioniert (41 Aufrufstellen) und trotzdem nichts beim Import passiert.
 * Methoden werden an die echte Instanz gebunden — drizzle-Methoden brauchen ihr
 * `this`, ein blosses Weiterreichen der Funktion wuerde brechen.
 */
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
  has(_target, prop) {
    return Reflect.has(getDb(), prop);
  },
});
