// ---------------------------------------------------------------------------
// Rahmen der öffentlichen Seite: Hauptnavigation und Footer.
//
// Liegt als Gruppe `chrome` in den Props der Seite „home" und ist unter
// /admin/seiten/home editierbar. Die Links zeigen auf die Unterseiten
// (/leistungen, /projekte, /events, /ueber-mich, /faq, /kontakt).
// ---------------------------------------------------------------------------

import { group, longtext, repeater, text } from "../schemas/fields";

export type ChromeLink = { label: string; href: string };
export type FooterColumn = { heading: string; links: ChromeLink[] };

export type ChromeContent = {
  nav: ChromeLink[];
  ctaLabel: string;
  ctaHref: string;
  footerText: string;
  badge: string;
  footerColumns: FooterColumn[];
  copyright: string;
};

export const CHROME_DEFAULTS: ChromeContent = {
  nav: [
    { label: "Leistungen", href: "/leistungen" },
    { label: "Projekte", href: "/projekte" },
    { label: "Events", href: "/events" },
    { label: "Über mich", href: "/ueber-mich" },
    { label: "FAQ", href: "/faq" },
    { label: "Kontakt", href: "/kontakt" },
  ],
  ctaLabel: "Erstgespräch",
  ctaHref: "/kontakt",
  footerText: "Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Aus Köln und Bonn, deutschlandweit.",
  badge: "Eingetragener Handwerksbetrieb · Handwerkskammer zu Köln · Betriebsnr. 1241751",
  footerColumns: [
    {
      heading: "Leistungen",
      links: [
        { label: "Social-Media-Content", href: "/leistungen#short-form-serie" },
        { label: "Imagefilme", href: "/projekte" },
        { label: "Interviews", href: "/leistungen" },
        { label: "Events", href: "/events" },
      ],
    },
    {
      heading: "Tobiasz Smith",
      links: [
        { label: "Über mich", href: "/ueber-mich" },
        { label: "Projekte", href: "/projekte" },
        { label: "FAQ", href: "/faq" },
        { label: "Kontakt", href: "/kontakt" },
      ],
    },
    {
      heading: "Rechtliches",
      links: [
        { label: "Impressum", href: "/impressum" },
        { label: "Datenschutz", href: "/datenschutz" },
        { label: "AGB", href: "/agb" },
      ],
    },
  ],
  copyright: "© 2026 Tobiasz Smith · Smith Visuals. Alle Rechte vorbehalten.",
};

const link = { label: text(10, "Beschriftung"), href: text(20, "Ziel", { description: "Z. B. /faq oder /events." }) };

export const CHROME_SCHEMA = group(
  5,
  "Navigation & Footer",
  {
    nav: repeater(10, "Hauptmenü", "label", link),
    ctaLabel: text(20, "Button im Menü, Beschriftung"),
    ctaHref: text(30, "Button im Menü, Ziel", { advanced: true }),
    footerText: longtext(40, "Footer, Kurztext"),
    badge: text(50, "Footer, Handwerksbetrieb-Hinweis"),
    footerColumns: repeater(60, "Footer, Linkspalten", "heading", {
      heading: text(10, "Überschrift"),
      links: repeater(20, "Links", "label", link),
    }),
    copyright: text(70, "Footer, Copyright-Zeile"),
  },
  { description: "Gilt für alle öffentlichen Seiten." },
);
