// ---------------------------------------------------------------------------
// Kontakt — Code-Default der Seite „kontakt". Trägt zusätzlich die
// Studio-Stammdaten (Gruppe `studio`), die Header, Footer und JSON-LD lesen.
// Editierbar unter /admin/seiten/kontakt, Schema: lib/site/schemas/kontakt.ts.
// ---------------------------------------------------------------------------
import { STUDIO_DEFAULTS, type StudioContent } from "./studio-content";

export type KontaktContent = {
  hero: { title: string; lead: string };
  direct: { title: string; text: string };
  form: { title: string; formKey: string };
  hours: { title: string; text: string };
  studio: StudioContent;
};

export const KONTAKT_DEFAULTS: KontaktContent = {
  hero: {
    title: "Erzähl mir von deiner Idee.",
    lead: "Das Erstgespräch ist kostenlos und unverbindlich. Schreib mir direkt oder über das Formular.",
  },
  direct: {
    title: "Lieber direkt?",
    text: "",
  },
  form: {
    title: "Projektanfrage",
    formKey: "general",
  },
  hours: {
    title: "Einsatzgebiet",
    text: "Köln, Bonn und ganz NRW.",
  },
  studio: STUDIO_DEFAULTS,
};
