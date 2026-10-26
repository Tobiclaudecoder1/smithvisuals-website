// ---------------------------------------------------------------------------
// Über mich — Code-Default der Seite „ueber-mich".
// Editierbar unter /admin/seiten/ueber-mich, Schema: lib/site/schemas/ueber-mich.ts.
// ---------------------------------------------------------------------------

export type UeberMichContent = {
  hero: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    signature: string;
    lead: string;
    imageSrc: string;
    imageAlt: string;
  };
  story: { eyebrow: string; title: string; paragraphs: string[] };
  values: { eyebrow: string; title: string; items: { title: string; text: string }[] };
  herzensprojekt: { eyebrow: string; title: string; text: string; youtubeId: string; posterSrc: string };
  set: { eyebrow: string; title: string; lead: string; images: string[]; instagramLabel: string };
  cta: { title: string; lead: string; label: string; href: string };
};

export const UEBER_MICH_DEFAULTS: UeberMichContent = {
  hero: {
    eyebrow: "Über mich",
    titleLine1: "The Man",
    titleLine2: "Behind the Scenes",
    signature: "Tobiasz Smith",
    lead: "Videograf und Fotograf aus dem Raum Köln/Bonn. Ich erzähle Geschichten von Marken, Schulen und Menschen, mit Bildern, die man nicht wegscrollt.",
    imageSrc: "/media/about/hero-photo-main.webp",
    imageAlt: "Tobiasz Smith am Set mit Funkgerät und Kamera",
  },
  story: {
    eyebrow: "Story",
    title: "Vom ersten Reel zur eigenen Produktion",
    paragraphs: [
      "Angefangen hat alles mit einer Kamera und der Frage, warum manche Videos hängen bleiben und andere nicht. Heute produziere ich mit Smith Visuals Imagefilme, Reels, Aftermovies und Fotografie für Unternehmen aus ganz NRW.",
      "Mein Schwerpunkt liegt auf Bildungseinrichtungen, Akademien und Flugschulen: Institutionen, die mit ehrlichen, hochwertigen Videos neue Schülerinnen, Schüler und Azubis gewinnen wollen. Gleichzeitig arbeite ich für Premium-Marken, Juweliere, Fitnessstudios und Modelabels.",
      "Ich plane, drehe, schneide und grade selbst. So bleibt die Handschrift vom Storyboard bis zum letzten Frame dieselbe, und du hast immer genau einen Ansprechpartner.",
    ],
  },
  values: {
    eyebrow: "Arbeitsweise",
    title: "Worauf du dich verlassen kannst",
    items: [
      { title: "Vorbereitung", text: "Skript, Shotlist und Ablaufplan stehen, bevor die Kamera läuft. Am Drehtag zählt jede Minute." },
      { title: "Handwerk", text: "Licht, Ton, Farbe: Details, die man nicht bewusst sieht, aber sofort spürt." },
      { title: "Tempo", text: "Klare Lieferzeiten und feste Korrekturschleifen. Pünktlich zum vereinbarten Termin." },
      { title: "Wirkung", text: "Content für die Plattform, auf der er laufen soll, mit dem Ziel, das du erreichen willst." },
    ],
  },
  herzensprojekt: {
    eyebrow: "Ein Herzensprojekt",
    title: "Den ersten Schulabschluss machen?",
    text: "Imagefilm für das Berufskolleg Bleibergquelle: junge Menschen erzählen, wie sie ihren Weg zum Abschluss gefunden haben. Ein Projekt, das mir besonders am Herzen liegt.",
    youtubeId: "ZWpNd88OiR8",
    posterSrc: "/media/projekte/berufskolleg/interview-1.webp",
  },
  set: {
    eyebrow: "Am Set",
    title: "Hinter der Kamera",
    lead: "Einblicke aus Drehtagen, Flügen und Shootings. Mehr davon auf Instagram.",
    images: [
      "/media/about/am-set-1.webp",
      "/media/about/am-set-2.webp",
      "/media/about/am-set-5.webp",
      "/media/about/am-set-3.webp",
      "/media/about/am-set-4.webp",
      "/media/about/am-set-6.webp",
      "/media/about/am-set-7.webp",
    ],
    instagramLabel: "@tobysmithvisuals folgen",
  },
  cta: {
    title: "Lass uns kennenlernen.",
    lead: "Das Erstgespräch ist kostenlos und unverbindlich. Per Telefon, WhatsApp oder E-Mail, ganz wie es dir passt.",
    label: "Kontakt aufnehmen",
    href: "/kontakt",
  },
};
