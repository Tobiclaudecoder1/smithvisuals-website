// ---------------------------------------------------------------------------
// Events-Seite (/events) — Code-Default der Seite „events".
// Entwurf: events/index.html. Projekte, Paket, FAQ und Kontakt nutzen dieselben
// Abschnitte wie die Startseite, mit eigenem Inhalt.
// Editierbar unter /admin/seiten/events, Schema: lib/site/schemas/events.ts.
// ---------------------------------------------------------------------------

import { FAQ_DEFAULTS, type FaqContent } from "./home/faq";
import { KONTAKT_DEFAULTS, type KontaktContent } from "./home/kontakt";
import { PAKETE_DEFAULTS, type PaketeContent } from "./home/pakete";
import { PORTFOLIO_DEFAULTS, type PortfolioContent } from "./home/portfolio";

export type EventCard = { title: string; text: string };

export type EventsContent = {
  hero: {
    badge: string;
    title: string;
    titleAccent: string;
    lead: string;
    ctaLabel: string;
    imageSrc: string;
    imageAlt: string;
  };
  formate: {
    eyebrow: string;
    title: string;
    lead: string;
    cards: EventCard[];
    imageSrc: string;
    imageAlt: string;
    benefitsTitle: string;
    benefits: string[];
  };
  referenzen: PortfolioContent;
  paket: PaketeContent;
  faq: FaqContent;
  kontakt: KontaktContent;
};

export const EVENTS_DEFAULTS: EventsContent = {
  hero: {
    badge: "50+ Events begleitet",
    title: "Event-Videos, die",
    titleAccent: "weiterwirken.",
    lead: "Aftermovies, Interviews vor Ort und Vorträge in voller Länge für Unternehmen und Veranstalter in Köln, Bonn und ganz Deutschland.",
    ctaLabel: "Event anfragen",
    imageSrc: "/assets/fotos/w15-unternehmen-events-hero.webp",
    imageAlt: "Event-Dreh mit Gimbal vor Publikum",
  },
  formate: {
    eyebrow: "Events & Veranstaltungen",
    title: "Event-Videos",
    lead: "Von Firmenevents und Kongressen bis zu Tagungen und Schulveranstaltungen: jedes Format aus einer Hand.",
    cards: [
      { title: "Aftermovie", text: "2 bis 4 Minuten, die Atmosphäre, Highlights und Emotionen Ihres Events auf den Punkt bringen." },
      { title: "Teaser am nächsten Tag", text: "30 bis 60 Sekunden, fertig innerhalb von 24 Stunden für Reichweite direkt nach dem Event." },
      { title: "Interviews & Testimonials vor Ort", text: "Stimmen von Gästen, Kunden, Speakern und Mitarbeitenden direkt in der echten Event-Atmosphäre eingefangen." },
      { title: "Vorträge & Panel-Talks in voller Länge", text: "Mehrkamera-Aufzeichnung mit sauberem Ton direkt vom Mischpult, wie beim X-PERIENCE Day von X-PHYSIO." },
      { title: "Social-Clips", text: "Reels und LinkedIn-Snippets aus dem Event-Material für wochenlange Sichtbarkeit auf Ihren Kanälen." },
      { title: "Fotos", text: "Event-Dokumentation und Mitarbeiter-Porträts am selben Tag, wie die rund 100 Porträts für ESN & More Nutrition." },
    ],
    imageSrc: "/assets/fotos/w10-die-chance-paneltalk.webp",
    imageAlt: "Panel-Talk-Dreh mit zwei Kameras",
    benefitsTitle: "Ihre Vorteile am Eventtag",
    benefits: [
      "Zwei Kameras gleichzeitig: jeder Moment im Kasten",
      "Live-Regiemonitor für Veranstalter am Set (bis 400 Meter Reichweite)",
      "Unauffälliges Auftreten im laufenden Programm",
      "Schnelle Lieferung: Teaser am nächsten Tag, Aftermovie in 1 bis 2 Wochen",
      "Ein Ansprechpartner für Video und Foto",
    ],
  },
  referenzen: {
    ...PORTFOLIO_DEFAULTS,
    eyebrow: "Referenzen",
    title: "Ausgewählte Event-Produktionen",
    lead: "Einblicke in vergangene Firmenevents, Kongresse und Panel-Talks.",
    ctaLabel: "",
    cards: [
      {
        title: "Carlution x RTL Event",
        tag: "Kundenevent",
        sub: "Vorträge, Gäste-Interviews & Recap-Video",
        text: "Gemeinsames Kundenevent von Carlution und RTL in Köln mit Vorträgen, Interviews und Recap-Video.",
        href: "/projekte/carlution-rtl",
        videoSrc: "/assets/portfolio/loops/carlution-rtl-loop.mp4",
        imageSrc: "/assets/portfolio/loops/carlution-rtl-poster.webp",
        imageAlt: "Ausschnitte vom Kundenevent von Carlution und RTL in Köln",
        imagePosition: "",
        categories: "",
      },
      {
        title: "eBus Summit 2025",
        tag: "Kongress & Messe",
        sub: "Event-Aftermovie",
        text: "Komplette Begleitung des eBus Summit 2025 mit einem Aftermovie, das die Energie der Bühne und der Speaker einfängt.",
        href: "/projekte/event",
        videoSrc: "/assets/projects/event-aftermovies/aftermovie-eebusummit-plugfest-2025-eebus.mp4",
        imageSrc: "",
        imageAlt: "Ausschnitte aus dem Aftermovie zum eBus Summit 2025",
        imagePosition: "",
        categories: "",
      },
      {
        title: "ESN & More Nutrition Event",
        tag: "Firmenevent & Porträts",
        sub: "Event-Begleitung & 100+ Mitarbeiterporträts",
        text: "Firmenevent mit Reden und Get-together begleitet, inklusive Porträtfotos von rund 100 Mitarbeitenden an einem Drehtag.",
        href: "/projekte/esn-more-nutrition",
        videoSrc: "/assets/projects/esn/esn-event-loop.mp4",
        imageSrc: "/assets/projects/esn/esn-event-loop-poster.webp",
        imageAlt: "Ausschnitt aus dem Aftermovie zum Teammeeting von ESN und More Nutrition",
        imagePosition: "",
        categories: "",
      },
    ],
  },
  paket: {
    ...PAKETE_DEFAULTS,
    sectionId: "event-paket",
    eyebrow: "Alles für Ihr Event",
    title: "Das Event-Paket",
    lead: "Klar kalkulierbar, individuell auf Ihren Programmablauf abgestimmt.",
    items: [
      {
        anchor: "",
        audience: "Für Unternehmen, Veranstalter & Bildungseinrichtungen",
        title: "Event-Paket",
        tagline: "Ganzer Eventtag · Aftermovie · Teaser am nächsten Tag",
        features: [
          "Ganzer Eventtag mit zwei Kameras gleichzeitig",
          "Aftermovie (2 bis 4 Minuten) für Website, Rückblick und Einladung",
          "Kurzer Teaser (30 bis 60 Sekunden) schon am nächsten Tag für Social Media",
          "Interviews und Stimmen von Gästen, Kunden und Speakern vor Ort",
          "Auf Wunsch: Vorträge und Panel-Talks in voller Länge mit Mischpult-Ton",
          "Auf Wunsch: Event-Dokumentation sowie Team- und Mitarbeiterfotos am selben Tag",
          "Live-Regiemonitor vor Ort & 2 Korrekturschleifen",
        ],
        ctaLabel: "Event-Paket anfragen",
        inquiry: "Event",
        highlight: true,
      },
    ],
    includedTitle: "",
    included: [],
  },
  faq: {
    ...FAQ_DEFAULTS,
    title: "Häufige Fragen zu Events",
    firstOpen: true,
    footerText: "",
    ctaLabel: "",
    items: [
      {
        question: "Wie schnell bekomme ich mein Aftermovie?",
        answer: "In der Regel innerhalb von 1 bis 2 Wochen. Ein kurzer Teaser für Social Media ist auf Wunsch schon am nächsten Tag fertig.",
      },
      {
        question: "Zeichnen Sie auch Vorträge und Panel-Talks in voller Länge auf?",
        answer: "Ja. Mit zwei Kameras gleichzeitig und sauberem Ton direkt vom Mischpult zeichne ich Keynotes, Vorträge und Panel-Talks in voller Länge auf.",
      },
      {
        question: "Kann ich am selben Tag auch Event- und Mitarbeiterfotos buchen?",
        answer: "Ja. Event-Fotografie sowie Team- und Mitarbeiterporträts sind direkt am selben Eventtag möglich, wie zum Beispiel rund 100 Mitarbeiterporträts beim Event von ESN & More Nutrition.",
      },
      {
        question: "Übernehmen Sie auch die Werbeanzeigen?",
        answer: "Ja, auf Wunsch schalte und betreue ich Meta Ads auf Instagram und Facebook. Das Werbebudget zahlen Sie direkt an Meta, meine Betreuung wird separat abgerechnet.",
      },
      {
        question: "In welcher Region begleiten Sie Events?",
        answer: "Mein Schwerpunkt liegt in Köln, Bonn und ganz NRW. Für größere Projekte, Messen und Events reise ich gern deutschlandweit.",
      },
    ],
  },
  kontakt: {
    ...KONTAKT_DEFAULTS,
    eyebrow: "Event anfragen",
    title: "Lassen Sie uns über Ihr nächstes Event sprechen.",
    lead: "Erzählen Sie mir kurz, wann Ihr Event stattfindet und was Sie vorhaben. Sie erhalten innerhalb von 24 Stunden eine Antwort.",
    text: "Ob Firmenevent, Messe, Kongress oder Tagung: Sie erhalten Videos und passende Fotos aus einer Hand.",
    badge: "",
    quickLabel: "",
    bigmailLabel: "",
  },
};
