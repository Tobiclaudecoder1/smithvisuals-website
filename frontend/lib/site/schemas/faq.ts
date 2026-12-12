import type { PageSchema } from "./types";
import { FAQ_SCHEMA } from "../home/faq";

// /faq: alle Fragen. Häkchen „Auf der Startseite“ übernimmt eine Frage in die
// Kurzfassung auf der Startseite.
export const FAQ_PAGE_SCHEMA: PageSchema = {
  faq: { ...FAQ_SCHEMA, order: 10 },
};
