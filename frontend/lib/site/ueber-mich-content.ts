// ---------------------------------------------------------------------------
// Über mich — Code-Default der Seite „ueber-mich".
// Editierbar unter /admin/seiten/ueber-mich, Schema: lib/site/schemas/ueber-mich.ts.
//
// Story und Arbeitsweise sind ein Entwurf (siehe PRODUCT.md, „Annahmen"):
// jede Aussage stammt aus der Originalseite, ihren Kundenstimmen oder der
// Instagram-Bio. Toby muss die Formulierungen noch gegenlesen.
// ---------------------------------------------------------------------------

export type UeberMichContent = {
  hero: {
    titleLine1: string;
    titleLine2: string;
    signature: string;
    lead: string;
    imageSrc: string;
    imageAlt: string;
  };
  story: { title: string; paragraphs: string[] };
  values: { title: string; items: { title: string; text: string }[] };
  herzensprojekt: { title: string; text: string; youtubeId: string; posterSrc: string };
  set: { title: string; lead: string; images: string[]; instagramLabel: string };
  cta: { title: string; lead: string; label: string; href: string };
};

export const UEBER_MICH_DEFAULTS: UeberMichContent = {
  hero: {
    titleLine1: "The Man",
    titleLine2: "Behind the Scenes",
    signature: "Tobiasz Smith",
    lead: "Videograf und Fotograf aus Rösrath bei Köln, unterwegs in Bonn und ganz NRW.",
    imageSrc: "/media/about/hero-photo-main.webp",
    imageAlt: "Tobiasz Smith am Set mit Funkgerät und Kamera",
  },
  story: {
    title: "Kurz zu mir",
    paragraphs: [
      "Ich bin Toby. Mit Smith Visuals produziere ich Imagefilme, Reels, Aftermovies und Fotos.",
      "Mein Schwerpunkt sind Akademien, Flugschulen und Berufskollegs, die mehr Schüler und mehr Azubis erreichen wollen. Dazu kommen Juweliere, Fitnessstudios, Modelabels und Events.",
      "Konzept, Skript, Dreh, Schnitt, Sounddesign und Farbkorrektur mache ich selbst. Du sprichst vom Erstgespräch bis zur Übergabe mit mir.",
    ],
  },
  values: {
    title: "So arbeite ich",
    items: [
      {
        title: "Vorbereitet",
        text: "Struktur, Skript und Ablauf stehen vor dem Drehtag. Beim Berufskolleg Bleibergquelle sind so acht Imagefilme an einem Tag entstanden.",
      },
      {
        title: "Am Set",
        text: "Ich führe selbst Regie. Für Advanced Aviation Training habe ich aus einem Flugzeug heraus ein anderes im Flug gefilmt.",
      },
      {
        title: "Dranbleiben",
        text: "Velten & Tönnies Juweliere und Maya House of Beauty buchen mich seit Längerem regelmäßig.",
      },
    ],
  },
  herzensprojekt: {
    title: "Ein Herzensprojekt",
    text: "„Den ersten Schulabschluss machen?“ Imagefilm für das Berufskolleg Bleibergquelle.",
    youtubeId: "ZWpNd88OiR8",
    posterSrc: "/media/projekte/berufskolleg/interview-1.webp",
  },
  set: {
    title: "Am Set",
    lead: "",
    images: [
      "/media/about/am-set-1.webp",
      "/media/about/am-set-2.webp",
      "/media/about/am-set-5.webp",
      "/media/about/am-set-3.webp",
      "/media/about/am-set-4.webp",
      "/media/about/am-set-6.webp",
      "/media/about/am-set-7.webp",
    ],
    instagramLabel: "Mehr auf Instagram",
  },
  cta: {
    title: "Lass uns kennenlernen.",
    lead: "Das Erstgespräch ist kostenlos. Per Telefon, WhatsApp oder E-Mail.",
    label: "Kontakt aufnehmen",
    href: "/kontakt",
  },
};
