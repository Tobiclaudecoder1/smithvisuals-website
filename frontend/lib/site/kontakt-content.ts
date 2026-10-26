// ---------------------------------------------------------------------------
// Kontakt — Code-Default der Seite „kontakt". Trägt zusätzlich die
// Studio-Stammdaten (Gruppe `studio`), die Header, Footer und JSON-LD lesen.
// Editierbar unter /admin/seiten/kontakt, Schema: lib/site/schemas/kontakt.ts.
// ---------------------------------------------------------------------------
import { STUDIO_DEFAULTS, type StudioContent } from "./studio-content";

export type KontaktContent = {
  hero: { eyebrow: string; title: string; lead: string };
  direct: { title: string; text: string };
  form: { title: string; formKey: string };
  hours: { title: string; text: string };
  studio: StudioContent;
};

export const KONTAKT_DEFAULTS: KontaktContent = {
  hero: {
    eyebrow: "Kontakt",
    title: "Erzähl mir von deiner Idee.",
    lead: "Schreib mir direkt oder nutze das Formular für ein unverbindliches Erstgespräch. Ich melde mich schnellstmöglich zurück.",
  },
  direct: {
    title: "Lieber direkt?",
    text: "Am schnellsten erreichst du mich per WhatsApp oder Telefon.",
  },
  form: {
    title: "Projektanfrage",
    formKey: "general",
  },
  hours: {
    title: "Einsatzgebiet",
    text: "Köln, Bonn, Rhein-Sieg und ganz NRW. Für größere Produktionen auch deutschlandweit.",
  },
  studio: STUDIO_DEFAULTS,
};
