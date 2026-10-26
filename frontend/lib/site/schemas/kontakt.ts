import type { PageSchema } from "./types";
import { group, longtext, text } from "./fields";

export const KONTAKT_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    title: text(20, "Überschrift"),
    lead: longtext(30, "Einleitung"),
  }),
  direct: group(20, "Direktkontakt", {
    title: text(10, "Überschrift"),
    text: longtext(20, "Text", { description: "Optional, steht unter der Überschrift." }),
  }),
  form: group(30, "Formular", {
    title: text(10, "Überschrift"),
    formKey: text(20, "Formular-Schlüssel", {
      description: "Welche Formularvorlage aus „Kontakt → Formulare“ hier erscheint.",
      advanced: true,
    }),
  }),
  hours: group(40, "Einsatzgebiet", {
    title: text(10, "Überschrift"),
    text: longtext(20, "Text"),
  }),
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
