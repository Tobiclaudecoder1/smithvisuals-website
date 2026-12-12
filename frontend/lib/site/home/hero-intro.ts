// Startseite: Einleitung unter dem Kopfbereich mit drei Kennzahl-Karten.
import { group, longtext, repeater, select, text } from "../schemas/fields";

export type HeroStatViz = "grid" | "stack" | "graph";
export type HeroStat = { count: string; suffix: string; label: string; sub: string; viz: HeroStatViz };

export type HeroIntroContent = {
  eyebrow: string;
  lead: string;
  trust: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  stats: HeroStat[];
};

export const HERO_INTRO_DEFAULTS: HeroIntroContent = {
  eyebrow: "Professionell. Planbar. Entspannt.",
  lead: "Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Klar geplant, entspannt gedreht, pünktlich geliefert.",
  trust: "Vertraut von ESN, Carlution, X-PHYSIO, MAYA House of Beauty und Advanced Aviation Training.",
  primaryLabel: "Kostenfreies Erstgespräch",
  primaryHref: "#kontakt",
  secondaryLabel: "Projekte ansehen",
  secondaryHref: "#portfolio",
  stats: [
    { count: "40", suffix: "+", label: "Videos an einem Drehtag", sub: "Batch-Produktion für Carlution", viz: "grid" },
    { count: "300", suffix: "+", label: "Projekte", sub: "für mehr als 80 Kunden seit 2022", viz: "stack" },
    { count: "1000", suffix: "+", label: "Videos produziert", sub: "Reels, Imagefilme, Events, Podcasts", viz: "graph" },
  ],
};

export const HERO_INTRO_SCHEMA = group(20, "Einleitung mit Kennzahlen", {
  eyebrow: text(10, "Über-Zeile"),
  lead: longtext(20, "Einleitungstext"),
  trust: longtext(30, "Referenz-Zeile", { description: "Kleine graue Zeile unter dem Text." }),
  primaryLabel: text(40, "Button 1, Beschriftung"),
  primaryHref: text(50, "Button 1, Ziel", { advanced: true }),
  secondaryLabel: text(60, "Button 2, Beschriftung"),
  secondaryHref: text(70, "Button 2, Ziel", { advanced: true }),
  stats: repeater(80, "Kennzahl-Karten", "label", {
    count: text(10, "Zahl", { description: "Nur Ziffern, zählt beim Einblenden hoch." }),
    suffix: text(20, "Zusatz hinter der Zahl", { description: "Z. B. +" }),
    label: text(30, "Beschriftung"),
    sub: text(40, "Unterzeile"),
    viz: select(50, "Grafik", [
      { value: "grid", label: "Kachel-Raster" },
      { value: "stack", label: "Ordner-Stapel" },
      { value: "graph", label: "Kurve" },
    ]),
  }),
});
