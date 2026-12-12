import type { PageSchema } from "./types";
import { LEISTUNGEN_SCHEMA } from "../home/leistungen";
import { SHORT_FORM_SCHEMA } from "../home/short-form";
import { CHANCE_SCHEMA } from "../home/chance";
import { USP_SCHEMA } from "../home/usp";
import { KOMPLETT_SCHEMA } from "../home/komplett";
import { ABLAUF_SCHEMA } from "../home/ablauf";
import { PAKETE_SCHEMA } from "../home/pakete";

// /leistungen: dieselben Abschnitte wie im Entwurf, eigene Inhalte je Seite.
export const LEISTUNGEN_PAGE_SCHEMA: PageSchema = {
  leistungen: { ...LEISTUNGEN_SCHEMA, order: 10, label: "Kopfbereich mit Leistungen" },
  shortForm: { ...SHORT_FORM_SCHEMA, order: 20 },
  chance: { ...CHANCE_SCHEMA, order: 30 },
  usp: { ...USP_SCHEMA, order: 40 },
  komplett: { ...KOMPLETT_SCHEMA, order: 50 },
  ablauf: { ...ABLAUF_SCHEMA, order: 60 },
  pakete: { ...PAKETE_SCHEMA, order: 70 },
};
