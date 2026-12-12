import type { PageSchema } from "./types";
import { group, text } from "./fields";
import { KONTAKT_SCHEMA as KONTAKT_SECTION_SCHEMA } from "../home/kontakt";

// /kontakt: der Kontaktabschnitt mit Anfrageformular, der auch am Ende der
// Startseite und jeder Unterseite steht, plus die Stammdaten der ganzen Website.
export const KONTAKT_SCHEMA: PageSchema = {
  kontakt: { ...KONTAKT_SECTION_SCHEMA, order: 10, description: "Steht auf /kontakt und am Ende der Startseite und aller Unterseiten außer /events." },
  studio: group(50, "Stammdaten des Studios", {
    name: text(10, "Name"),
    owner: text(20, "Inhaber"),
    tagline: text(30, "Claim"),
    email: text(40, "E-Mail"),
    phone: text(50, "Telefon (Anzeige)"),
    phoneHref: text(60, "Telefon (Link)", { description: "Format tel:+49…", advanced: true }),
    whatsappHref: text(70, "WhatsApp-Link", { description: "Format https://wa.me/49…" }),
    instagramHandle: text(80, "Instagram-Name"),
    instagramHref: text(90, "Instagram-Link"),
    linkedinHref: text(100, "LinkedIn-Link"),
    street: text(110, "Straße"),
    city: text(120, "PLZ und Ort"),
    region: text(130, "Region"),
    vatId: text(140, "USt-IdNr.", { advanced: true }),
  }, { description: "Gilt für die ganze Website: Header, Footer, Kontaktdaten und Suchmaschinen-Angaben." }),
};
