// ---------------------------------------------------------------------------
// Startseite — Code-Default der Seite „home".
//
// Redaktionell editierbar unter /admin/seiten/home. Jeder Wert hier ist der
// Fallback für ein leeres Feld; Struktur und Labels stehen in
// lib/site/schemas/home.ts.
// ---------------------------------------------------------------------------

export type HomeService = {
  title: string;
  text: string;
  href: string;
  /** Standbild der Bento-Kachel. */
  posterSrc: string;
  /** Stummer Loop, läuft beim Überfahren bzw. im Bild. Leer = nur Standbild. */
  previewSrc: string;
};
export type Testimonial = { quote: string; author: string; company: string; logo: string };
export type ClientLogo = { name: string; logo: string; href: string };
export type ProcessStep = { title: string; text: string };

export type HomeContent = {
  hero: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    lead: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    videoSrc: string;
    posterSrc: string;
    rotatingWords: string[];
  };
  clients: { eyebrow: string; items: ClientLogo[] };
  work: { eyebrow: string; title: string; lead: string; linkLabel: string; moreTitle: string };
  intro: {
    eyebrow: string;
    title: string;
    text: string;
    imageSrc: string;
    imageAlt: string;
    stats: { value: string; label: string }[];
  };
  services: { eyebrow: string; title: string; lead: string; items: HomeService[] };
  testimonials: { eyebrow: string; title: string; lead: string; items: Testimonial[] };
  process: { eyebrow: string; title: string; steps: ProcessStep[] };
  cta: { eyebrow: string; title: string; lead: string; label: string; href: string };
};

const K = "/media/kunden";

export const HOME_DEFAULTS: HomeContent = {
  hero: {
    eyebrow: "Videografie & Fotografie · Köln · Bonn · NRW",
    titleLine1: "Cinematic Visuals",
    titleLine2: "for Modern Brands",
    lead: "Cineastische Videos und hochwertige Fotos für Unternehmen, Marken und Kreative. Von der Idee über den Dreh bis zum fertigen Schnitt.",
    primaryLabel: "Projekt starten",
    primaryHref: "/kontakt",
    secondaryLabel: "Arbeiten ansehen",
    secondaryHref: "/portfolio",
    videoSrc: "/media/showreel/showreel.mp4",
    posterSrc: "/media/showreel/showreel.webp",
    rotatingWords: ["Imagefilme", "Reels", "Aftermovies", "Produktfotos", "Drohnenflüge"],
  },
  clients: {
    eyebrow: "Marken, die mir vertrauen",
    items: [
      { name: "Advanced Aviation Training", logo: `${K}/aat-logo.svg`, href: "https://advanced-aviation.de/" },
      { name: "Velten & Tönnies Juweliere", logo: `${K}/velten-toennies.webp`, href: "https://www.velten-toennies-juweliere.de/" },
      { name: "Berufskolleg Bleibergquelle", logo: `${K}/berufskolleg-bleibergquelle.webp`, href: "https://www.bkbleibergquelle.de/" },
      { name: "Noroo", logo: `${K}/noroo.webp`, href: "https://noroo.de/" },
      { name: "SG8 Drive Fahrschule", logo: `${K}/sg8-drive.webp`, href: "https://sg8drive.de/" },
      { name: "Sport-Treff", logo: `${K}/sport-treff.webp`, href: "https://sport-treff.de/" },
      { name: "Maya House of Beauty", logo: `${K}/maya.svg`, href: "https://mayahouseofbeauty.de/" },
      { name: "Okinii Sushi & Grill", logo: `${K}/okinii.webp`, href: "https://okinii.de/" },
      { name: "Kölner Kompass", logo: `${K}/koelner-kompass.webp`, href: "https://www.koelner-kompass.de/" },
      { name: "Mosec Sicherheitsdienst", logo: `${K}/mosec-dekra.webp`, href: "https://mo-sec.de/" },
      { name: "Fronhofer Galeria", logo: `${K}/fronhofer-galeria.webp`, href: "https://www.fronhofer-galeria.de/" },
      { name: "Sion im Carré", logo: `${K}/sion-im-carre.webp`, href: "https://www.sion.de/sion-gastro/gastronomie/" },
      { name: "Siam Tulip Wellness", logo: `${K}/siam-tulip.webp`, href: "" },
      { name: "Villa First", logo: `${K}/villa-first.webp`, href: "" },
    ],
  },
  work: {
    eyebrow: "Ausgewählte Arbeiten",
    title: "Bilder, die bleiben.",
    lead: "Vom Air-to-Air-Shooting über der Rheinebene bis zum Reel für eine Streetwear-Marke: ein Auszug aus den letzten Produktionen.",
    linkLabel: "Alle Projekte",
    moreTitle: "Weitere Arbeiten",
  },
  intro: {
    eyebrow: "Smith Visuals",
    title: "Ein Ansprechpartner. Von der Idee bis zur Übergabe.",
    text: "Hinter Smith Visuals steht Tobiasz Smith, Videograf und Fotograf aus dem Raum Köln/Bonn. Ich plane, drehe, schneide und grade selbst. Dadurch bleibt die Handschrift vom ersten Storyboard bis zum letzten Frame dieselbe, und du hast genau einen Menschen, der dein Projekt kennt.",
    imageSrc: "/media/about/portrait.webp",
    imageAlt: "Tobiasz Smith mit Kamera und Gimbal",
    stats: [
      { value: "14+", label: "Marken & Institutionen" },
      { value: "3", label: "Drehtage Air-to-Air" },
      { value: "8", label: "Imagefilme an einem Tag" },
    ],
  },
  services: {
    eyebrow: "Leistungen",
    title: "Was ich für dich produziere",
    lead: "Drei Disziplinen, eine Bildsprache. Jedes Paket wird individuell auf Marke und Branche zugeschnitten.",
    items: [
      {
        title: "Social Media Content",
        text: "TikToks, Reels und Karussells, die hängen bleiben. Strategisch fundierter Content, der organische Reichweite aufbaut.",
        href: "/leistungen#social-media",
        posterSrc: "/media/projekte/sport-treff/ramtin.webp",
        previewSrc: "/media/projekte/sport-treff/ramtin-preview.mp4",
      },
      {
        title: "Videografie",
        text: "Cineastische Imagefilme, High-End-Testimonials und Drohnenaufnahmen, die Emotionen wecken und Vertrauen schaffen.",
        href: "/leistungen#videografie",
        posterSrc: "/media/projekte/events/eebus-summit.webp",
        previewSrc: "/media/projekte/events/eebus-summit-preview.mp4",
      },
      {
        title: "Foto-Shootings",
        text: "Produkt-, Lifestyle- und Corporate-Shootings, druckreif geliefert und abgestimmt auf Web, Print und Social.",
        href: "/leistungen#fotografie",
        posterSrc: "/media/projekte/produkte/dsc02586.webp",
        previewSrc: "",
      },
    ],
  },
  testimonials: {
    eyebrow: "Kundenstimmen",
    title: "Vom Fitnessstudio bis zur Flugschule.",
    lead: "Marken aus den unterschiedlichsten Branchen vertrauen auf Smith Visuals.",
    items: [
      {
        quote:
          "Smith Visuals hat für uns am Flugplatz Bonn-Hangelar ein komplettes visuelles Konzept umgesetzt: drei volle Drehtage mit Imagefilm, Hero-Video und sämtlichen Fotos, die heute unsere Website prägen. Besonders beeindruckend waren die Air-to-Air-Aufnahmen, technisch und logistisch eine echte Herausforderung, die perfekt gemeistert wurde.",
        author: "Advanced Aviation Training",
        company: "Flugschule · Bonn-Hangelar",
        logo: `${K}/aat-logo.svg`,
      },
      {
        quote:
          "Gerade bei hochwertigen Produkten wie unseren Luxusuhren und unserem Brillantschmuck kommt es auf Präzision und ein gutes Gespür für Details an. Genau das bringt Toby jedes Mal mit. Für uns ist Smith Visuals ein verlässlicher Partner.",
        author: "Velten & Tönnies",
        company: "Juweliere",
        logo: `${K}/velten-toennies.webp`,
      },
      {
        quote:
          "Smith Visuals hat für uns alles von der Planung über die Struktur bis hin zum Skript übernommen und die Dreharbeiten souverän geleitet. Die Videos haben auf Instagram deutlich mehr Reichweite gebracht und unsere Online-Präsenz spürbar gestärkt.",
        author: "SG8 Drive",
        company: "Fahrschule · Bonn",
        logo: `${K}/sg8-drive.webp`,
      },
      {
        quote:
          "Einen ganzen Drehtag von acht Stunden übernommen und in dieser Zeit acht Imagefilme professionell umgesetzt. Strukturierter Ablauf, durchdachtes Setup, reibungslose Produktion. Wir können Smith Visuals uneingeschränkt weiterempfehlen.",
        author: "Berufskolleg Bleibergquelle",
        company: "Schule",
        logo: `${K}/berufskolleg-bleibergquelle.webp`,
      },
      {
        quote:
          "Toby hat ein sehr gutes Auge für Details und setzt unsere Produkte und unsere Marke jedes Mal genau richtig in Szene. Smith Visuals ist mittlerweile ein fester Bestandteil unserer Content-Produktion.",
        author: "Maya House of Beauty",
        company: "Beauty",
        logo: `${K}/maya.svg`,
      },
      {
        quote:
          "Die Produktfotos für unsere Skincare-Linie waren professionell in Szene gesetzt. Auch zwei Jahre später nutzen wir sie noch, weil sie zeitlos und hochwertig sind.",
        author: "Lenimor",
        company: "Skin Care",
        logo: "",
      },
    ],
  },
  process: {
    eyebrow: "Ablauf",
    title: "In sechs Schritten zum fertigen Film",
    steps: [
      { title: "Erstgespräch", text: "Kostenlos und unverbindlich: Ziel, Zielgruppe, Kanäle, Budget." },
      { title: "Konzept & Storyboard", text: "Idee, Skript und Shotlist, damit am Drehtag jede Minute sitzt." },
      { title: "Produktion", text: "Dreh mit Sony A7V & ZV-E1, GM-Objektiven, Gimbal und Drohne." },
      { title: "Editing & Sound", text: "Schnitt, Color Grading in DaVinci Resolve, Sounddesign, Untertitel." },
      { title: "Feedback & Revision", text: "Feste Korrekturschleifen, klar abgestimmt statt endlos." },
      { title: "Finale Übergabe", text: "Optimiert für jede Plattform, pünktlich zum vereinbarten Termin." },
    ],
  },
  cta: {
    eyebrow: "Projekt starten",
    title: "Genug gelesen.",
    lead: "Lass uns gemeinsam etwas Großes kreieren. Erzähl mir von deiner Idee, und wir bringen sie auf die Leinwand.",
    label: "Kostenloses Erstgespräch",
    href: "/kontakt",
  },
};
