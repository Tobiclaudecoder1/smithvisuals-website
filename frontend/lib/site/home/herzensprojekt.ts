// Startseite, Abschnitt „Ein Herzensprojekt“ (Entwurf: sections/portfolio-video.html).

import { group, image, longtext, text, video } from "../schemas/fields";

export type HerzensprojektContent = {
  title: string;
  text: string;
  videoSrc: string;
  posterSrc: string;
  posterAlt: string;
  playLabel: string;
  creditLabel: string;
  partnerName: string;
  partnerDomain: string;
  partnerHref: string;
  partnerLogo: string;
};

export const HERZENSPROJEKT_DEFAULTS: HerzensprojektContent = {
  title: "Ein Herzensprojekt",
  text: "Für das Teammeeting von ESN und More Nutrition im Oktober 2026 war ich in Frankfurt mittendrin: Interviews mit dem Team, Vorträge, Gruppenfotos und eine Abendveranstaltung mit Blick über die Skyline. Genau solche Projekte liebe ich: echte Menschen, jede Menge Energie und eine Marke, die man in jedem Bild spürt. Das Aftermovie zeigt, wie viel Stimmung in diesen Tagen steckte.",
  videoSrc: "/assets/projects/esn/esn-aftermovie.mp4",
  posterSrc: "/assets/projects/esn/esn-aftermovie-poster.webp",
  posterAlt: "Aftermovie vom Teammeeting von ESN und More Nutrition in Frankfurt, produziert von Smith Visuals",
  playLabel: "Video abspielen: ESN und More Nutrition Aftermovie",
  creditLabel: "Produziert im Auftrag von",
  partnerName: "Alves Media",
  partnerDomain: "alvesmedia.de",
  partnerHref: "https://alvesmedia.de/",
  partnerLogo: "/assets/logos/alves-media.png",
};

export const HERZENSPROJEKT_SCHEMA = group(
  140,
  "Herzensprojekt",
  {
    title: text(10, "Überschrift"),
    text: longtext(20, "Text"),
    videoSrc: video(30, "Video", { description: "Lädt erst beim Klick auf Play, mit Ton und Steuerung." }),
    posterSrc: image(40, "Vorschaubild"),
    posterAlt: text(50, "Vorschaubild, Beschreibung", { advanced: true }),
    playLabel: text(60, "Play-Button, Beschriftung für Screenreader", { advanced: true }),
    creditLabel: text(70, "Auftraggeber, Einleitung", { description: "Leer lassen, um die Zeile auszublenden." }),
    partnerName: text(80, "Auftraggeber, Name"),
    partnerDomain: text(90, "Auftraggeber, Domain (Anzeige)"),
    partnerHref: text(100, "Auftraggeber, Link", { advanced: true }),
    partnerLogo: image(110, "Auftraggeber, Logo"),
  },
);
